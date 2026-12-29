import { forwardRef } from 'react';
import { motion } from 'framer-motion';

/**
 * Reusable Input component with label, error, icon support
 */
const Input = forwardRef(
  (
    {
      label,
      error,
      icon: Icon,
      className = '',
      inputClassName = '',
      hint,
      ...props
    },
    ref
  ) => {
    return (
      <div className={`w-full ${className}`}>
        {label && <label className="label">{label}</label>}
        <div className="relative">
          {Icon && (
            <Icon
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />
          )}
          <input
            ref={ref}
            className={`
              input
              ${error ? 'input-error' : ''}
              ${Icon ? 'pl-10' : ''}
              ${inputClassName}
            `}
            {...props}
          />
        </div>
        {error ? (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-1.5 text-xs font-medium text-danger"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
