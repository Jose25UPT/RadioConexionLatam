import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/** Estado vacío elegante y consistente. */
export default function EmptyState({ icon, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon ? (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/40">
          {icon}
        </div>
      ) : null}
      <div className="space-y-1.5">
        <p className="font-display text-xl text-white/85">{title}</p>
        {description ? <p className="mx-auto max-w-sm text-sm leading-relaxed text-white/40">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
