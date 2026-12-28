import type { ReactNode } from 'react';

export interface Column<Item> {
  header: string;
  render: (item: Item) => ReactNode;
}

export function DataTable<Item extends { id: string }>({
  caption,
  columns,
  items,
  error,
  emptyMessage,
  minWidthClass = 'min-w-[860px]',
}: {
  caption: string;
  columns: Column<Item>[];
  items: Item[] | undefined;
  /** Shown while there are no items to fall back on. */
  error?: Error | null;
  emptyMessage: string;
  /** The table scrolls sideways when the page is narrower than this. */
  minWidthClass?: string;
}) {
  if (!items) {
    return error ? (
      <p role="alert" className="p-6 text-sm text-danger">
        This list could not be loaded. {error.message}
      </p>
    ) : (
      <p className="p-6 text-sm text-muted">Loading…</p>
    );
  }

  if (items.length === 0) {
    return <p className="p-6 text-sm text-muted">{emptyMessage}</p>;
  }

  return (
    <div
      className="records relative overflow-x-auto"
      role="region"
      aria-label={caption}
      tabIndex={0}
    >
      <table className={`w-full ${minWidthClass} text-left text-sm`}>
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.header} scope="col" className="px-5 py-3 font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-copy">
          {items.map((item) => (
            <tr key={item.id} className="align-middle">
              {columns.map((column) => (
                <td
                  data-label={column.header}
                  key={column.header}
                  className="px-5 py-4 tabular-nums"
                >
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
