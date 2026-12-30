interface EqualizerProps {
  playing?: boolean;
  bars?: number;
  className?: string;
  barClassName?: string;
}

// Alturas fijas (deterministas) para evitar saltos entre renders.
const HEIGHTS = [38, 64, 92, 54, 76, 44, 88, 60, 34, 70, 50, 96, 46, 82, 58, 40];

/** Visualizador de audio decorativo. */
export default function Equalizer({ playing = true, bars = 8, className = '', barClassName = '' }: EqualizerProps) {
  return (
    <span
      aria-hidden="true"
      className={['flex h-6 items-end gap-[3px]', playing ? '' : 'eq-paused', className].filter(Boolean).join(' ')}
    >
      {Array.from({ length: bars }, (_, i) => {
        const height = HEIGHTS[i % HEIGHTS.length];
        return (
          <span
            key={i}
            className={['eq-bar w-[3px]', barClassName].filter(Boolean).join(' ')}
            style={{
              height: `${height}%`,
              animationDelay: `${(i % 8) * 0.09}s`,
              animationDuration: `${0.9 + (i % 4) * 0.15}s`,
            }}
          />
        );
      })}
    </span>
  );
}
