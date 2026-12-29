import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Reusable Select component
 */
const Select = forwardRef(
  ({ label, error, options = [], placeholder, className = '', ...props }, ref) => {
    return (
      <div className={`w-full ${className}`}>
        {label && <label className="label">{label}</label>}
        <div className="relative">
          <select
            ref={ref}
            className={`input appearance-none pr-10 ${error ? 'input-error' : ''}`}
            {...props}
          >
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
        </div>
        {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Select;
