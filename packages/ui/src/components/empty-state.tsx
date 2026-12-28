import { cn } from '../lib/cn.js';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-start gap-4 empty rounded-xl border border-dashed border-control bg-surface p-6 sm:p-10',
        className,
      )}
    >
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        {description ? (
          <p className="max-w-xl text-sm leading-6 text-muted">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
