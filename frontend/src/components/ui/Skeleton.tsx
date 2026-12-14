interface SkeletonProps {
  className?: string;
  rounded?: string;
}

/** Bloque de carga con brillo sutil. */
export default function Skeleton({ className = '', rounded = 'rounded-2xl' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        rounded,
        'relative overflow-hidden border border-white/[0.06] bg-white/[0.03]',
        className,
      ].join(' ')}
    >
      <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/[0.06] to-transparent bg-[length:200%_100%]" />
    </div>
  );
}
