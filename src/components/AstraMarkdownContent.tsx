import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * Safe, zero-HTML-injection Markdown + Math renderer tailored for Astra's streaming lessons:
 * - Short descriptive headings
 * - Spaced paragraphs
 * - Bold / italic / inline code / safe https links
 * - KaTeX inline ($...$, \(...\)) and display ($$...$$, \[...\]) math equations
 * - Fenced code blocks with copy button (handles incomplete closing fence mid-stream)
 * - Bullet & numbered lists
 * - Responsive comparison/vocabulary tables (preserves Unicode Hanzi, Pinyin, German ä/ö/ü/ß)
 * - Key conclusion / callout blockquotes (subtle hairline surface, no heavy border-l-4)
 */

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

function isSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: [label](url), `code`, $$math$$, \[math\], \(math\), $math$, **bold**, *italic*
  const pattern =
    /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const tokenKey = `${keyPrefix}_${partIdx++}`;

    if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeExternalUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={tokenKey}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[var(--accent-primary)] underline underline-offset-2 hover:opacity-80 break-words"
          >
            <span>{linkMatch[1]}</span>
            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
          </a>
        );
      } else {
        nodes.push(linkMatch ? linkMatch[1] : token);
      }
    } else if (token.startsWith('`')) {
      nodes.push(
        <code
          key={tokenKey}
          className="px-1.5 py-0.5 rounded bg-[var(--world-surface)] border border-[var(--world-border)] font-mono text-[11px] world-text break-words"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith('$$') && token.endsWith('$$')) ||
      (token.startsWith('\\[') && token.endsWith('\\]'))
    ) {
      const tex = token.slice(2, -2).trim();
      const html = renderLatexSafe(tex, true);
      nodes.push(
        html ? (
          <span
            key={tokenKey}
            className="block my-2 overflow-x-auto py-1 text-center"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <span key={tokenKey} className="block my-1.5 font-mono text-center text-[11px]">
            {tex}
          </span>
        )
      );
    } else if (
      (token.startsWith('\\(') && token.endsWith('\\)')) ||
      (token.startsWith('$') && token.endsWith('$'))
    ) {
      const tex = token.startsWith('$') ? token.slice(1, -1).trim() : token.slice(2, -2).trim();
      const html = renderLatexSafe(tex, false);
      nodes.push(
        html ? (
          <span
            key={tokenKey}
            className="inline-block align-middle mx-0.5"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <span key={tokenKey} className="font-mono text-[11px]">
            {tex}
          </span>
        )
      );
    } else if (token.startsWith('**')) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold world-text">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*')) {
      nodes.push(
        <em key={tokenKey} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some sandboxed contexts
    }
  };

  return (
    <div className="rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)] overflow-hidden my-2">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--world-border)] bg-[var(--world-surface-soft)]">
        <span className="text-[10px] font-mono uppercase tracking-wider world-text-muted">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 text-[10px] world-text-muted hover:text-[var(--world-text)] cursor-pointer"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[11px] leading-relaxed font-mono world-text">
        <code>{code}</code>
      </pre>
    </div>
  );
};

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') && !trimmed.includes('-')) return false;
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

export const AstraMarkdownContent: React.FC<{ content: string; isStreaming?: boolean }> = ({
  content,
  isStreaming = false,
}) => {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.trim()) return null;

  const lines = normalized.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block (handles unclosed fence gracefully mid-stream)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(<CodeBlock key={`code_${i}`} language={lang} code={codeLines.join('\n')} />);
      continue;
    }

    // Multi-line display math block ($$ ... $$ or \[ ... \])
    if (trimmed.startsWith('$$') || trimmed.startsWith('\\[')) {
      const closer = trimmed.startsWith('$$') ? '$$' : '\\]';
      const firstBody = trimmed.slice(2);
      if (firstBody.includes(closer)) {
        const tex = firstBody.slice(0, firstBody.indexOf(closer)).trim();
        const html = renderLatexSafe(tex, true);
        blocks.push(
          html ? (
            <div
              key={`math_${i}`}
              className="my-2 overflow-x-auto py-1 text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre key={`math_${i}`} className="my-2 font-mono text-[11px] text-center world-text">
              {tex}
            </pre>
          )
        );
        i += 1;
        continue;
      }
      const mathLines: string[] = firstBody.trim() ? [firstBody] : [];
      i += 1;
      while (i < lines.length && !lines[i].includes(closer)) {
        mathLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        const closePos = lines[i].indexOf(closer);
        const tail = lines[i].slice(0, closePos).trim();
        if (tail) mathLines.push(tail);
        i += 1;
      }
      const tex = mathLines.join('\n').trim();
      const html = renderLatexSafe(tex, true);
      blocks.push(
        html ? (
          <div
            key={`math_${i}`}
            className="my-2 overflow-x-auto py-1 text-center"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <pre key={`math_${i}`} className="my-2 font-mono text-[11px] text-center world-text">
            {tex}
          </pre>
        )
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr_${i}`}
          className="border-t my-4"
          style={{ borderColor: 'var(--world-border)' }}
        />
      );
      i += 1;
      continue;
    }

    // Headings with clean section separation
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const cls =
        level === 1
          ? 'text-[15px] font-serif-display font-bold world-text pt-3 pb-1.5 border-b border-[var(--world-border)]'
          : level === 2
          ? 'text-[14px] font-serif-display font-semibold world-text pt-3 pb-1.5 border-b border-[var(--world-border)]'
          : 'text-[13px] font-semibold world-text pt-2 tracking-tight';
      blocks.push(
        <div key={`h_${i}`} className={cls}>
          {renderInline(headingText, `hi_${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().length > 0) {
        rows.push(parseTableCells(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={`tbl_${i}`}
          className="my-3 overflow-x-auto rounded-xl border border-[var(--world-border)] bg-[var(--world-surface)]"
        >
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead className="bg-[var(--world-surface-soft)] border-b border-[var(--world-border)]">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3.5 py-2.5 font-semibold world-text whitespace-nowrap">
                    {renderInline(h, `th_${i}_${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--world-border)]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="align-top">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5 world-text-muted leading-relaxed">
                      {renderInline(row[cIdx] ?? '', `td_${i}_${rIdx}_${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote & Themed Coaching Callout Cards (THE HARD TRUTH / WHAT THIS SHOWS / THE CONSEQUENCE)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const joinedFirst = quoteLines[0] || '';
      const calloutMeta:
        | { label: string; accentVar: string; softBg: string; bodyLines: string[] }
        | null = /^(\*\*|\b)?THE HARD TRUTH\b[:\s-]*/i.test(joinedFirst)
        ? {
            label: 'THE HARD TRUTH',
            accentVar: 'var(--accent-rose)',
            softBg: 'color-mix(in srgb, var(--accent-rose) 12%, var(--world-surface))',
            bodyLines: [
              joinedFirst.replace(/^\*{0,2}THE HARD TRUTH\*{0,2}[:\s-]*/i, '').trim(),
              ...quoteLines.slice(1),
            ].filter(Boolean),
          }
        : /^(\*\*|\b)?WHAT THIS SHOWS\b[:\s-]*/i.test(joinedFirst)
        ? {
            label: 'WHAT THIS SHOWS',
            accentVar: 'var(--accent-primary)',
            softBg: 'color-mix(in srgb, var(--accent-primary) 11%, var(--world-surface))',
            bodyLines: [
              joinedFirst.replace(/^\*{0,2}WHAT THIS SHOWS\*{0,2}[:\s-]*/i, '').trim(),
              ...quoteLines.slice(1),
            ].filter(Boolean),
          }
        : /^(\*\*|\b)?THE NON-NEGOTIABLE STANDARD\b[:\s-]*/i.test(joinedFirst)
        ? {
            label: 'THE NON-NEGOTIABLE STANDARD',
            accentVar: 'var(--accent-sage)',
            softBg: 'color-mix(in srgb, var(--accent-sage) 13%, var(--world-surface))',
            bodyLines: [
              joinedFirst.replace(/^\*{0,2}THE NON-NEGOTIABLE STANDARD\*{0,2}[:\s-]*/i, '').trim(),
              ...quoteLines.slice(1),
            ].filter(Boolean),
          }
        : /^(\*\*|\b)?THE CONSEQUENCE\b[:\s-]*/i.test(joinedFirst)
        ? {
            label: 'THE CONSEQUENCE',
            accentVar: 'var(--accent-brass)',
            softBg: 'color-mix(in srgb, var(--accent-brass) 13%, var(--world-surface))',
            bodyLines: [
              joinedFirst.replace(/^\*{0,2}THE CONSEQUENCE\*{0,2}[:\s-]*/i, '').trim(),
              ...quoteLines.slice(1),
            ].filter(Boolean),
          }
        : null;

      if (calloutMeta) {
        blocks.push(
          <div
            key={`callout_${i}`}
            className="my-3 rounded-2xl border p-4 space-y-1.5"
            style={{
              backgroundColor: calloutMeta.softBg,
              borderColor: calloutMeta.accentVar,
            }}
          >
            <div
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: calloutMeta.accentVar }}
            >
              {calloutMeta.label}
            </div>
            {calloutMeta.bodyLines.map((ql, qIdx) => (
              <p key={qIdx} className="text-[13px] leading-relaxed world-text">
                {renderInline(ql, `co_${i}_${qIdx}`)}
              </p>
            ))}
          </div>
        );
      } else {
        blocks.push(
          <div
            key={`q_${i}`}
            className="my-3 rounded-xl border border-[var(--world-border-strong)] bg-[var(--accent-primary-soft)] px-4 py-3 text-[13px] leading-relaxed world-text"
          >
            {quoteLines.map((ql, qIdx) => (
              <p key={qIdx} className={qIdx > 0 ? 'mt-1.5' : ''}>
                {renderInline(ql, `qi_${i}_${qIdx}`)}
              </p>
            ))}
          </div>
        );
      }
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul_${i}`} className="list-disc pl-5 space-y-1.5 text-[13px] leading-relaxed world-text">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `uli_${i}_${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol_${i}`} className="list-decimal pl-5 space-y-1.5 text-[13px] leading-relaxed world-text">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `oli_${i}_${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (gather contiguous non-special lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const nextTrim = lines[i].trim();
      if (
        !nextTrim ||
        nextTrim.startsWith('```') ||
        nextTrim.startsWith('$$') ||
        nextTrim.startsWith('\\[') ||
        nextTrim.startsWith('>') ||
        /^(#{1,4})\s+/.test(nextTrim) ||
        /^[-*+]\s+/.test(nextTrim) ||
        /^\d+\.\s+/.test(nextTrim) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nextTrim) ||
        (nextTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(nextTrim);
      i += 1;
    }
    blocks.push(
      <p key={`p_${i}`} className="text-[13px] leading-relaxed world-text">
        {renderInline(paraLines.join(' '), `pi_${i}`)}
      </p>
    );
  }

  return (
    <div className="space-y-4 break-words">
      {blocks}
      {isStreaming && (
        <span
          aria-hidden="true"
          className="inline-block w-1.5 h-3.5 rounded-xs bg-[var(--accent-primary)] animate-pulse align-middle"
        />
      )}
    </div>
  );
};
