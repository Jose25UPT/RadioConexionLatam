interface ChipProps {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  title?: string;
  tone?: 'dark' | 'light';
}

/** Píldora de filtro/categoría. */
export default function Chip({ active = false, onClick, children, className = '', title, tone = 'dark' }: ChipProps) {
  const base = 'chip';
  const skin =
    tone === 'light'
      ? active
        ? 'border-amber-500 bg-amber-500 text-ink-950 shadow-[0_10px_24px_-14px_rgba(245,158,11,0.9)]'
        : 'border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-700'
      : active
        ? 'chip-active'
        : 'chip-idle';

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={[base, skin, className].filter(Boolean).join(' ')}
    >
      {children}
    </button>
  );
}
