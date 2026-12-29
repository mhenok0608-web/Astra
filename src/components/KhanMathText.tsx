import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface KhanMathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { kind: 'text'; value: string }
  | { kind: 'math_inline'; value: string }
  | { kind: 'math_block'; value: string }
  | { kind: 'bold'; value: string }
  | { kind: 'code'; value: string };

/**
 * Splits prose containing LaTeX ($...$, $$...$$, \(...\), \[...\]),
 * **bold**, and `inline code` into safe renderable segments.
 */
function parseRichMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  const pattern =
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$|\*\*[^*\n]+?\*\*|`[^`\n]+?`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', value: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('$$') && token.endsWith('$$')) {
      segments.push({ kind: 'math_block', value: token.slice(2, -2).trim() });
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      segments.push({ kind: 'math_block', value: token.slice(2, -2).trim() });
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      segments.push({ kind: 'math_inline', value: token.slice(2, -2).trim() });
    } else if (token.startsWith('$') && token.endsWith('$')) {
      segments.push({ kind: 'math_inline', value: token.slice(1, -1).trim() });
    } else if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ kind: 'bold', value: token.slice(2, -2) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push({ kind: 'code', value: token.slice(1, -1) });
    } else {
      segments.push({ kind: 'text', value: token });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', value: input.slice(lastIndex) });
  }

  return segments;
}

function renderLatexSafe(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'html',
    });
  } catch {
    return '';
  }
}

export const KhanMathText: React.FC<KhanMathTextProps> = ({ text, className = '' }) => {
  const segments = useMemo(() => parseRichMathSegments(text || ''), [text]);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.kind === 'math_block') {
          const html = renderLatexSafe(seg.value, true);
          return html ? (
            <span
              key={idx}
              className="block my-2 overflow-x-auto py-1 text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <span key={idx} className="block my-2 font-mono text-center">
              {seg.value}
            </span>
          );
        }
        if (seg.kind === 'math_inline') {
          const html = renderLatexSafe(seg.value, false);
          return html ? (
            <span
              key={idx}
              className="inline-block align-middle mx-0.5"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <span key={idx} className="font-mono">
              {seg.value}
            </span>
          );
        }
        if (seg.kind === 'bold') {
          return (
            <strong key={idx} className="font-semibold">
              {seg.value}
            </strong>
          );
        }
        if (seg.kind === 'code') {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded bg-[var(--world-surface-soft)] border border-[var(--world-border)] font-mono text-[0.9em]"
            >
              {seg.value}
            </code>
          );
        }
        return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
      })}
    </span>
  );
};
