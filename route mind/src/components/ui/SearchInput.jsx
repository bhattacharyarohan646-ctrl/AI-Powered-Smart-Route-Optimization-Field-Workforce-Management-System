import { Search, X } from 'lucide-react';

/**
 * Search input with clear button
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  autoFocus,
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        size={18}
      />
      <input
        type="text"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-10 pr-10"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-white"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
