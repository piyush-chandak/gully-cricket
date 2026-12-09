import React from 'react';

export type AlertVariant = 'coral' | 'yellow' | 'mint' | 'blue' | 'pink' | 'default';

export interface AlertProps {
  variant?: AlertVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  variant = 'default',
  icon,
  children,
  className = '',
}) => {
  const classes = ['nb-alert', variant !== 'default' ? `nb-alert--${variant}` : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role="alert">
      {icon && <span className="nb-alert-icon">{icon}</span>}
      <div className="nb-alert-body">{children}</div>
    </div>
  );
};
