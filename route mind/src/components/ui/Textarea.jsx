import { forwardRef } from 'react';

/**
 * Reusable Textarea component
 */
const Textarea = forwardRef(
  ({ label, error, className = '', rows = 4, ...props }, ref) => {
    return (
      <div className={`w-full ${className}`}>
        {label && <label className="label">{label}</label>}
        <textarea
          ref={ref}
          rows={rows}
          className={`input resize-none ${error ? 'input-error' : ''}`}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea;
