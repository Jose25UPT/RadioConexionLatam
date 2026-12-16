import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, slugify } from '../../lib/format';

/**
 * Cinta de última hora: da movimiento y ritmo de portal justo debajo del hero.
 * Reutiliza el endpoint de noticias, sin lógica adicional.
 */
export default function NewsTicker() {
  const { data } = useNoticias('', 8);
  const items = data.slice(0, 8);

  if (!items.length) return null;

  const loop = [...items, ...items];

  return (
    <section
      aria-label="Últimas noticias"
      className="relative border-y border-white/[0.07] bg-ink-950 text-white"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-brand-line" />

      <div className="flex items-stretch">
        <div className="relative z-10 flex shrink-0 items-center gap-2 border-r border-white/10 bg-gradient-to-r from-fuchsia-700/25 to-transparent px-4 sm:px-6">
          <Flame className="h-3.5 w-3.5 text-gold-300" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-200">Última hora</span>
        </div>

        <div className="marquee min-w-0 flex-1 py-3">
          <div className="marquee-track gap-8">
            {loop.map((n, i) => (
              <Link
                key={`${n.id}-${i}`}
                to={`/noticia/${n.slug || slugify(n.titulo)}`}
                className="group inline-flex shrink-0 items-center gap-2.5 text-[12px] text-white/60 transition-colors hover:text-white"
              >
                <span className="h-1 w-1 shrink-0 rounded-full bg-fuchsia-400/70" />
                <span className="max-w-[46ch] truncate font-medium">{n.titulo}</span>
                <span className="hidden shrink-0 text-[10px] uppercase tracking-[0.14em] text-white/25 sm:inline">
                  {formatFecha(n.fecha)}
                </span>
                <ArrowUpRight className="h-3 w-3 shrink-0 text-white/25 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold-300" />
              </Link>
            ))}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-ink-950 to-transparent"
          />
        </div>

        <div className="hidden shrink-0 items-center border-l border-white/10 px-4 sm:flex">
          <Link
            to="/noticias"
            className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35 transition-colors hover:text-white"
          >
            Ver todo
          </Link>
        </div>
      </div>
    </section>
  );
}
