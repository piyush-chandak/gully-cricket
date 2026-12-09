import React from 'react';

export type CardVariant = 'default' | 'lime' | 'blue' | 'yellow' | 'pink' | 'mint' | 'lavender';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  variant?: CardVariant;
  title?: React.ReactNode;
  action?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  variant = 'default',
  title,
  action,
  className = '',
  children,
  ...props
}) => {
  const classes = ['nb-card', variant !== 'default' ? `nb-card--${variant}` : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} {...props}>
      {(title || action) && (
        <div className="nb-card-head">
          {title && <h2 className="nb-card-title">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
};
