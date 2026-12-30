import { useState, useMemo } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/utils/helpers';

export function DataTable({
  columns,
  data = [],
  rowKey = 'id',
  onRowClick,
  initialSort = null,
  emptyMessage = 'No matching records found.',
  dense = false,
}) {
  const [sort, setSort] = useState(initialSort);

  const handleSort = (key) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  const sortedData = useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return data;
    return [...data].sort((a, b) => {
      const av = col.sortValue ? col.sortValue(a) : a[sort.key];
      const bv = col.sortValue ? col.sortValue(b) : b[sort.key];
      if (av === bv) return 0;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [data, sort, columns]);

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-line/80 bg-surface shadow-paper">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-line/80 bg-elevated/45">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  'text-[11.5px] font-semibold text-ink-secondary whitespace-nowrap select-none',
                  dense ? 'px-3.5 py-2.5' : 'px-5 py-3.5',
                  col.align === 'right' && 'text-right',
                  col.sortable && 'cursor-pointer hover:text-ink transition-colors',
                  col.className
                )}
                onClick={col.sortable ? () => handleSort(col.key) : undefined}
              >
                <span className={cn('inline-flex items-center gap-1.5', col.align === 'right' && 'justify-end')}>
                  {col.label}
                  {col.sortable &&
                    (sort?.key === col.key ? (
                      sort.dir === 'asc' ? (
                        <ArrowUp className="w-3 h-3 text-signal" />
                      ) : (
                        <ArrowDown className="w-3 h-3 text-signal" />
                      )
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-40" />
                    ))}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-5 py-12 text-center text-[13px] text-ink-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sortedData.map((row, idx) => (
              <tr
                key={row[rowKey] || idx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'border-b border-line/55 last:border-b-0 transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-elevated/45'
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'text-[13px] text-ink align-middle',
                      dense ? 'px-3.5 py-2.5' : 'px-5 py-3.5',
                      col.align === 'right' && 'text-right',
                      col.cellClassName
                    )}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
