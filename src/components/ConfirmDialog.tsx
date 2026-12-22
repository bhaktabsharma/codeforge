import { useEffect, useRef, type ReactNode } from 'react';

export function ConfirmDialog({ open, title, children, confirmLabel, danger, onConfirm, onCancel }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement;
    cancelRef.current?.focus();
    return () => { (returnTo.current as HTMLElement | null)?.focus?.(); };
  }, [open]);

  if (!open) return null;
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); onCancel(); }
    if (e.key === 'Tab') {
      e.preventDefault();
      (document.activeElement === cancelRef.current ? confirmRef : cancelRef).current?.focus();
    }
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onKeyDown={onKeyDown}
        className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-2xl">
        <h2 id="dlg-title" className="text-lg font-semibold">{title}</h2>
        <div className="mt-2 text-sm text-muted">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onCancel} className="rounded-lg border border-line px-3.5 py-2 text-sm hover:bg-surface2">Cancel</button>
          <button ref={confirmRef} type="button" onClick={onConfirm}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold ${danger ? 'bg-danger text-black' : 'bg-accent text-onaccent'}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
