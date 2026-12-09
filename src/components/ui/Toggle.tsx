import React from 'react';

export interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const Toggle: React.FC<ToggleProps> = ({ label, description, checked, onChange }) => {
  return (
    <div
      className="nb-toggle-row"
      role="switch"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange(!checked)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange(!checked);
        }
      }}
    >
      <div>
        <div style={{ fontSize: 13, fontWeight: 800 }}>{label}</div>
        {description && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{description}</div>}
      </div>
      <div className={`nb-toggle-pill ${checked ? 'is-on' : ''}`}>
        <div className="nb-toggle-knob" />
      </div>
    </div>
  );
};
