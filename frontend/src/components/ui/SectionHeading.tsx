import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: 'left' | 'center';
  tone?: 'dark' | 'light';
  className?: string;
  id?: string;
  /** Muestra el número de sección; se calcula solo según las secciones visibles. */
  index?: string;
}

/** Encabezado de sección consistente en todo el sitio. */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  tone = 'light',
  className = '',
  id,
  index,
}: SectionHeadingProps) {
  const centered = align === 'center';
  const dark = tone === 'dark';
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
      <div className="max-w-2xl">
        {eyebrow ? (
          <div className={['mb-4 flex items-center gap-3', centered ? 'justify-center' : ''].join(' ')}>
            {index ? (
              <span
                className={[
                  'section-index font-display text-[11px] font-bold tabular-nums tracking-[0.18em]',
                  dark ? 'text-gold-300/80' : 'text-amber-600/80',
                ].join(' ')}
              />
            ) : null}
            <span
              className={[
                'h-px w-8 bg-gradient-to-r to-transparent',
                dark ? 'from-fuchsia-400/80' : 'from-fuchsia-500/70',
              ].join(' ')}
            />
            <span
              className={[
                'text-[11px] font-semibold uppercase tracking-label',
                dark ? 'text-fuchsia-200/80' : 'text-amber-700',
              ].join(' ')}
            >
              {eyebrow}
            </span>
          </div>
        ) : null}
        <h2
          className={[
            'sweep font-display text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.75rem]',
            dark ? 'text-white' : 'text-stone-900',
          ].join(' ')}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={[
              'mt-4 max-w-xl text-[15px] leading-relaxed sm:text-base',
              dark ? 'text-white/60' : 'text-stone-500',
            ].join(' ')}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}
