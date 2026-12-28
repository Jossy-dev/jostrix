'use client';

import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@jostrix/ui';
import { hideSecrets, type Snippet } from '@/lib/snippets';
import { CopyButton } from './copy-button';

/** Code examples in tabs. Copying always gives the real code, even while secrets are hidden. */
export function Snippets({
  label,
  snippets,
  secrets = [],
  hidden = false,
  toolbar,
}: {
  label: string;
  snippets: Snippet[];
  secrets?: (string | null | undefined)[];
  hidden?: boolean;
  toolbar?: ReactNode;
}) {
  const [activeKey, setActiveKey] = useState(snippets[0]?.key);
  const active = snippets.find((item) => item.key === activeKey) ?? snippets[0];

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const next = step && snippets[(index + step + snippets.length) % snippets.length];
    if (next) {
      event.preventDefault();
      setActiveKey(next.key);
      event.currentTarget.parentElement
        ?.querySelector<HTMLElement>(`[data-key="${next.key}"]`)
        ?.focus();
    }
  }

  if (!active) {
    return null;
  }

  return (
    <div className="code-window overflow-hidden rounded-xl border border-line bg-inset">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-2">
        <div role="tablist" aria-label={label} className="flex max-w-full flex-wrap">
          {snippets.map((item, index) => {
            const isActive = item.key === active.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                data-key={item.key}
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveKey(item.key)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={cn(
                  'h-11 whitespace-nowrap rounded-lg px-2 sm:px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
                  isActive ? 'bg-selected text-ink' : 'text-muted hover:text-ink',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          {toolbar}
          <CopyButton key={active.key} value={active.code} />
        </div>
      </div>
      <pre
        key={active.key}
        role="tabpanel"
        aria-label={active.label}
        tabIndex={0}
        className="overflow-x-auto p-4 text-sm leading-6 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
      >
        <code>{hidden ? hideSecrets(active.code, secrets) : active.code}</code>
      </pre>
    </div>
  );
}
