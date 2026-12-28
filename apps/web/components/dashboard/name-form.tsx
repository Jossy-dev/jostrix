'use client';

import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Input } from '@jostrix/ui';
import { FormError, FormField } from '@/components/forms/form-field';

/** A form with one name. Extra fields go in `children`. */
export function NameForm({
  label,
  hint,
  initialName = '',
  placeholder,
  maxLength = 80,
  submitLabel,
  busyLabel,
  autoFocus = false,
  requireChange = false,
  onSubmit,
  onCancel,
  children,
}: {
  label: string;
  hint?: string;
  initialName?: string;
  placeholder?: string;
  maxLength?: number;
  submitLabel: string;
  busyLabel: string;
  autoFocus?: boolean;
  /** Turns the button off until the name differs from the first one. */
  requireChange?: boolean;
  onSubmit: (name: string) => Promise<void>;
  onCancel?: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const [name, setName] = useState(initialName);
  const [nameError, setNameError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // State only updates on the next render, which is too late for a fast second click.
  const isLocked = useRef(false);
  const isUnchanged = requireChange && name.trim() === initialName;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isLocked.current) {
      return;
    }
    const value = name.trim();
    if (value.length < 2) {
      setNameError('Use at least 2 characters.');
      return;
    }
    setNameError(undefined);
    setFormError(null);
    isLocked.current = true;
    setIsBusy(true);
    try {
      await onSubmit(value);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'That did not work. Try again.');
    } finally {
      isLocked.current = false;
      setIsBusy(false);
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={(event) => void handleSubmit(event)}>
      <FormField id={id} label={label} error={nameError} {...(hint ? { hint } : {})}>
        <Input
          id={id}
          value={name}
          placeholder={placeholder}
          maxLength={maxLength}
          autoFocus={autoFocus}
          autoComplete="off"
          aria-invalid={Boolean(nameError)}
          aria-describedby={`${id}-error`}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(undefined);
          }}
        />
      </FormField>
      {children}
      <FormError>{formError}</FormError>
      <div className="flex justify-end gap-3">
        {onCancel ? (
          <Button variant="secondary" disabled={isBusy} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={isBusy || isUnchanged}>
          {isBusy ? busyLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
