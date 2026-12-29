import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronUp, ChevronDown, Loader2 } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * A generic, reusable table component with search, sorting, and loading states.
 *
 * @param {object} props - Component props.
 * @param {Array<object>} props.data - The array of data objects to display.
 * @param {Array<object>} props.columns - An array defining table columns. Each object should have `key`, `header`, and optional `render` properties.
 * @param {string} [props.searchQuery] - The current search query string.
 * @param {function} [props.onSearchChange] - Callback for when the search query changes.
 * @param {string} [props.sortKey] - The key of the column currently being sorted.
 * @param {'asc' | 'desc'} [props.sortDirection] - The current sort direction.
 * @param {function} [props.onSortChange] - Callback for when the sort changes.
 * @param {boolean} [props.isLoading] - Whether the table is currently loading data.
 * @param {string} [props.emptyMessage] - Message to display when data is empty.
 * @param {React.ReactNode} [props.actions] - Optional actions to display above the table.
 */
export default function Table({
  data,
  columns,
  searchQuery,
  onSearchChange,
  sortKey,
  sortDirection,
  onSortChange,
  isLoading,
  emptyMessage = 'No data available.',
  actions,
}) {
  const handleSort = (key) => {
    if (!onSortChange) return;
    if (sortKey === key) {
      onSortChange(key, sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(key, 'asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return data;

    return [...data].sort((a, b) => {
      const aValue = a[sortKey];
      const bValue = b[sortKey];

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }
      // Fallback for other types or mixed types
      return 0;
    });
  }, [data, sortKey, sortDirection]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {onSearchChange && (
          <div className="relative flex-1">
            <Input
              placeholder="Search..."
              icon={Search}
              value={searchQuery || ''}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        )}
        {actions && <div className="flex-shrink-0">{actions}</div>}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-100 dark:border-white/5 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="p-3.5">
                  {column.sortable ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      className="flex items-center gap-1"
                      onClick={() => handleSort(column.key)}
                    >
                      {column.header}
                      {sortKey === column.key && sortDirection === 'asc' && <ChevronUp size={14} />}
                      {sortKey === column.key && sortDirection === 'desc' && <ChevronDown size={14} />}
                      {sortKey !== column.key && <ChevronUp size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
                    </Button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            <AnimatePresence mode="wait">
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className="p-4 text-center text-slate-500 dark:text-slate-400">
                    <Loader2 className="animate-spin inline-block mr-2" size={16} /> Loading data...
                  </td>
                </tr>
              ) : sortedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="p-4 text-center text-slate-500 dark:text-slate-400">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                sortedData.map((row, rowIndex) => (
                  <motion.tr
                    key={row.id || rowIndex} // Assuming 'id' is unique, fallback to index
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    {columns.map((column) => (
                      <td key={column.key} className="p-3.5">
                        {column.render ? column.render(row) : row[column.key]}
                      </td>
                    ))}
                  </motion.tr>
                ))
              )}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}