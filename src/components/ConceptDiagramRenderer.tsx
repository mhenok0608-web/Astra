import React from 'react';
import type { ConceptDiagramSpec } from '../types/adaptiveLearning';

interface ConceptDiagramRendererProps {
  diagram: ConceptDiagramSpec;
  compact?: boolean;
}

export const ConceptDiagramRenderer: React.FC<ConceptDiagramRendererProps> = ({
  diagram,
  compact = false,
}) => {
  const nodes = (diagram.nodes ?? []).slice(0, 4);
  if (nodes.length === 0) return null;

  const isVertical = diagram.kind === 'hierarchy' && nodes.length >= 3;
  const width = isVertical ? 540 : Math.max(540, nodes.length * 165);
  const height = isVertical ? 235 : compact ? 155 : 178;

  const positions = new Map<string, { x: number; y: number; w: number; h: number }>();

  if (isVertical) {
    const root = nodes[0];
    const children = nodes.slice(1);
    positions.set(root.id, { x: width / 2, y: 46, w: 220, h: 56 });
    const spacing = width / Math.max(1, children.length);
    children.forEach((child, idx) => {
      positions.set(child.id, {
        x: spacing * idx + spacing / 2,
        y: 172,
        w: Math.min(168, spacing - 16),
        h: 64,
      });
    });
  } else {
    const slotW = width / nodes.length;
    const boxW = Math.min(148, slotW - 22);
    const boxH = compact ? 74 : 84;
    nodes.forEach((node, idx) => {
      positions.set(node.id, {
        x: slotW * idx + slotW / 2,
        y: height / 2 + 8,
        w: boxW,
        h: boxH,
      });
    });
  }

  const edges =
    diagram.edges && diagram.edges.length > 0
      ? diagram.edges
      : nodes.slice(0, -1).map((n, idx) => ({ from: n.id, to: nodes[idx + 1].id, label: '' }));

  const markerId = `arrow_${diagram.title.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}_${nodes.length}`;

  return (
    <div className="rounded-xl border border-indigo-500/20 bg-slate-900/5 dark:bg-slate-950/60 p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
          Visual Concept Diagram · {diagram.title}
        </p>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 capitalize">
          {diagram.kind} view
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[460px]"
          role="img"
          aria-label={`Diagram: ${diagram.title}`}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-indigo-500 dark:text-indigo-400" />
            </marker>
          </defs>

          {edges.map((edge, idx) => {
            const fromPos = positions.get(edge.from);
            const toPos = positions.get(edge.to);
            if (!fromPos || !toPos) return null;

            const x1 = isVertical ? fromPos.x : fromPos.x + fromPos.w / 2;
            const y1 = isVertical ? fromPos.y + fromPos.h / 2 : fromPos.y;
            const x2 = isVertical ? toPos.x : toPos.x - toPos.w / 2 - 4;
            const y2 = isVertical ? toPos.y - toPos.h / 2 - 4 : toPos.y;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            return (
              <g key={`${edge.from}_${edge.to}_${idx}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-indigo-400/80 dark:text-indigo-400/75"
                  markerEnd={`url(#${markerId})`}
                />
                {edge.label ? (
                  <text
                    x={midX}
                    y={isVertical ? midY + 2 : midY - 10}
                    textAnchor="middle"
                    className="fill-slate-600 dark:fill-slate-300 text-[10px] font-semibold"
                  >
                    {edge.label.slice(0, 18)}
                  </text>
                ) : null}
              </g>
            );
          })}

          {nodes.map((node) => {
            const pos = positions.get(node.id);
            if (!pos) return null;
            const x = pos.x - pos.w / 2;
            const y = pos.y - pos.h / 2;
            const isHighlighted = Boolean(node.highlight);

            const words = node.label.split(/\s+/);
            const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
            const line2 = words.length > 2 ? words.slice(Math.ceil(words.length / 2)).join(' ') : '';

            return (
              <g key={node.id}>
                <rect
                  x={x}
                  y={y}
                  width={pos.w}
                  height={pos.h}
                  rx={12}
                  className={
                    isHighlighted
                      ? 'fill-indigo-500/15 stroke-indigo-500 dark:fill-indigo-500/25 dark:stroke-indigo-400'
                      : 'fill-white/95 stroke-slate-300 dark:fill-slate-900/95 dark:stroke-slate-700'
                  }
                  strokeWidth={isHighlighted ? 2 : 1.4}
                />
                <text
                  x={pos.x}
                  y={line2 ? pos.y - 10 : pos.y - 2}
                  textAnchor="middle"
                  className={
                    isHighlighted
                      ? 'fill-indigo-800 dark:fill-indigo-200 text-[11.5px] font-bold'
                      : 'fill-slate-800 dark:fill-slate-100 text-[11.5px] font-bold'
                  }
                >
                  {line1.slice(0, 24)}
                </text>
                {line2 ? (
                  <text
                    x={pos.x}
                    y={pos.y + 5}
                    textAnchor="middle"
                    className={
                      isHighlighted
                        ? 'fill-indigo-800 dark:fill-indigo-200 text-[11.5px] font-bold'
                        : 'fill-slate-800 dark:fill-slate-100 text-[11.5px] font-bold'
                    }
                  >
                    {line2.slice(0, 24)}
                  </text>
                ) : null}
                {node.sublabel ? (
                  <text
                    x={pos.x}
                    y={pos.y + (line2 ? 22 : 17)}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-medium"
                  >
                    {node.sublabel.slice(0, 28)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
