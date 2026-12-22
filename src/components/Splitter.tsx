import { useRef } from 'react';

/** Resizes the panel after it: the right-hand one (axis "x") or the bottom one (axis "y"). */
export function Splitter({ axis, label, value, min, max, onChange, className = '' }: {
  axis: 'x' | 'y'; label: string; value: number; min: number; max: number; onChange: (v: number) => void; className?: string;
}) {
  const drag = useRef<{ at: number; from: number } | null>(null);
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  const pos = (e: React.PointerEvent) => (axis === 'x' ? e.clientX : e.clientY);
  return (
    <div role="separator" tabIndex={0} aria-label={label} aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
      onPointerDown={(e) => { drag.current = { at: pos(e), from: value }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current) set(drag.current.from + drag.current.at - pos(e)); }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
      onKeyDown={(e) => {
        const grow = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
        const shrink = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        if (e.key === grow || e.key === shrink) { e.preventDefault(); set(value + (e.key === grow ? 24 : -24)); }
      }}
      className={`shrink-0 touch-none bg-line hover:bg-accent focus-visible:bg-accent ${axis === 'x' ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize'} ${className}`} />
  );
}
