interface ChipProps {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  title?: string;
}

/** Píldora de filtro/categoría. */
export default function Chip({ active = false, onClick, children, className = '', title }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={['chip', active ? 'chip-active' : 'chip-idle', className].filter(Boolean).join(' ')}
    >
      {children}
    </button>
  );
}
