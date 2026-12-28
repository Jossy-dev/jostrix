'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Input } from '@jostrix/ui';
import { FormError } from '@/components/forms/form-field';

/** A modal window. The browser traps focus, closes it on Escape, and returns focus afterwards. */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) {
        opener.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) {
          onClose();
        }
      }}
      className="w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-0 text-copy backdrop:bg-overlay"
    >
      <div className="p-6">
        <h2 id={titleId} className="break-words text-lg font-semibold text-ink">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

/** Asks before something that is hard to undo, and stays open with the reason if it fails. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  busyLabel,
  danger = false,
  typeToConfirm,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  danger?: boolean;
  /** The person has to type this text first. */
  typeToConfirm?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // State only updates on the next render, which is too late for a fast second click.
  const isLocked = useRef(false);
  const inputId = useId();
  const isBlocked = typeToConfirm !== undefined && typed.trim() !== typeToConfirm;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isLocked.current || isBlocked) {
      return;
    }
    isLocked.current = true;
    setIsBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'That did not work. Try again.');
      isLocked.current = false;
      setIsBusy(false);
    }
  }

  return (
    <Dialog title={title} onClose={() => (isBusy ? undefined : onClose())}>
      <form className="mt-3 space-y-5" onSubmit={(event) => void handleSubmit(event)}>
        <div className="space-y-3 text-sm leading-6">{children}</div>
        {typeToConfirm !== undefined ? (
          <div className="space-y-2">
            <label htmlFor={inputId} className="block text-sm">
              Type <strong className="font-mono text-ink">{typeToConfirm}</strong> to confirm
            </label>
            <Input
              id={inputId}
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        ) : null}
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" disabled={isBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={isBusy || isBlocked}>
            {isBusy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
