interface LiveDotProps {
  label?: string;
  className?: string;
  size?: 'sm' | 'md';
}

/** Indicador "en vivo" con pulso. */
export default function LiveDot({ label, className = '', size = 'md' }: LiveDotProps) {
  const dot = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2';
  return (
    <span className={['inline-flex items-center gap-2', className].filter(Boolean).join(' ')}>
      <span className="relative flex">
        <span className={`absolute inline-flex ${dot} animate-ping rounded-full bg-brand-400 opacity-70`} />
        <span className={`relative inline-flex ${dot} rounded-full bg-brand-400`} />
      </span>
      {label ? (
        <span className="text-[11px] font-semibold uppercase tracking-label text-white/60">{label}</span>
      ) : null}
    </span>
  );
}
