interface SkeletonProps {
  className?: string;
  rounded?: string;
  tone?: 'dark' | 'light';
}

/** Bloque de carga con brillo sutil. */
export default function Skeleton({ className = '', rounded = 'rounded-2xl', tone = 'dark' }: SkeletonProps) {
  const skin =
    tone === 'light'
      ? 'border-stone-200 bg-stone-100/80'
      : 'border-white/[0.06] bg-white/[0.03]';
  const shimmer =
    tone === 'light'
      ? 'via-white/70'
      : 'via-white/[0.06]';

  return (
    <div aria-hidden="true" className={[rounded, 'relative overflow-hidden border', skin, className].join(' ')}>
      <div
        className={`absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent ${shimmer} to-transparent bg-[length:200%_100%]`}
      />
    </div>
  );
}
