import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
  id?: string;
}

/** Encabezado de sección consistente en todo el sitio. */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  className = '',
  id,
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <div
      id={id}
      className={[
        'flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between',
        centered ? 'sm:flex-col sm:items-center sm:text-center' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow ? (
          <div className={['mb-4 flex items-center gap-3', centered ? 'justify-center' : ''].join(' ')}>
            <span className="h-px w-8 bg-gradient-to-r from-brand-400/80 to-transparent" />
            <span className="eyebrow text-brand-200/80">{eyebrow}</span>
          </div>
        ) : null}
        <h2 className="title-display text-3xl leading-[1.1] sm:text-4xl lg:text-[2.75rem]">{title}</h2>
        {description ? (
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-300 sm:text-base">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}
