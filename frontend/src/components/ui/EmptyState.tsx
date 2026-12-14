import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  tone?: 'dark' | 'light';
}

/** Estado vacío elegante y consistente. */
export default function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
  tone = 'dark',
}: EmptyStateProps) {
  const light = tone === 'light';

  return (
    <div
      className={[
        'flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed px-6 py-16 text-center',
        light ? 'border-stone-300 bg-white/70' : 'border-white/10 bg-white/[0.02]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon ? (
        <div
          className={[
            'flex h-14 w-14 items-center justify-center rounded-2xl border',
            light ? 'border-amber-200 bg-amber-50 text-amber-600' : 'border-white/10 bg-white/[0.04] text-white/40',
          ].join(' ')}
        >
          {icon}
        </div>
      ) : null}
      <div className="space-y-1.5">
        <p className={['font-display text-xl', light ? 'text-stone-800' : 'text-white/85'].join(' ')}>{title}</p>
        {description ? (
          <p
            className={[
              'mx-auto max-w-sm text-sm leading-relaxed',
              light ? 'text-stone-500' : 'text-white/40',
            ].join(' ')}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
