import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, id, className = '', ...props }) => {
  const inputId = id || (label ? `nb-input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <div className="nb-field">
      {label && (
        <label className="nb-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`nb-input ${error ? 'nb-input--error' : ''} ${className}`.trim()}
        {...props}
      />
      {error && <span className="nb-error-text">{error}</span>}
    </div>
  );
};
