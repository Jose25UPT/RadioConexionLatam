import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Play } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, mediaUrl, slugify } from '../../lib/format';
import SectionHeading from '../ui/SectionHeading';
import Skeleton from '../ui/Skeleton';
import Equalizer from '../ui/Equalizer';

export default function VideoLibrary() {
  const { data, loading } = useNoticias('', 12);
  const [filter, setFilter] = useState('Todas');

  const categories = useMemo(() => {
    const set = new Set(data.map((n) => n.categoria).filter(Boolean));
    return ['Todas', ...Array.from(set).slice(0, 5)];
  }, [data]);

  const items = useMemo(
    () => (filter === 'Todas' ? data : data.filter((n) => n.categoria === filter)),
    [data, filter],
  );

  return (
    <section
      id="biblioteca"
      className="bg-gradient-to-b from-ink-100/70 via-ink-50 to-white py-16 sm:py-24"
    >
      <div className="container-page">
        <SectionHeading
          eyebrow="Biblioteca"
          title={
            <>
              Episodios y <span className="text-fuchsia-700">notas</span>
            </>
          }
          description="Ordenados por fecha. Pasa el cursor para ver la vista previa."
          action={
            <Link
              to="/noticias"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-stone-500 transition-colors hover:text-stone-900"
            >
              Ver todo <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        {/* Filtros: pestañas finas, sin píldoras de más. */}
        <div className="mt-9 flex flex-wrap gap-x-7 gap-y-2 border-b border-stone-200">
          {categories.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={[
                  '-mb-px border-b-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300',
                  active
                    ? 'border-fuchsia-600 text-stone-900'
                    : 'border-transparent text-stone-400 hover:text-stone-700',
                ].join(' ')}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} tone="light" className="h-60 w-full" rounded="rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="mt-14 text-center text-sm text-stone-400">
            Todavía no hay publicaciones en esta categoría.
          </p>
        ) : (
          <div key={filter} className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((n, i) => (
              <Link
                key={n.id}
                to={`/noticia/${n.slug || slugify(n.titulo)}`}
                style={{ animationDelay: `${Math.min(i, 5) * 45}ms` }}
                className="group animate-fade-up overflow-hidden rounded-2xl border border-stone-200/80 bg-white transition-all duration-300 ease-smooth hover:-translate-y-1 hover:border-fuchsia-200 hover:shadow-[0_28px_60px_-38px_rgba(112,26,117,0.45)]"
              >
                <div className="relative aspect-video overflow-hidden bg-stone-100">
                  <img
                    src={mediaUrl(n.imagen)}
                    alt={n.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-transparent" />

                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-ink-950 opacity-0 shadow-lg transition-opacity duration-300 group-hover:opacity-100">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                  </span>

                  <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur">
                    {n.categoria}
                  </span>
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-fuchsia-600/90 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
                    <Equalizer bars={3} className="h-2.5" />
                    Preview
                  </span>
                </div>

                <div className="p-5">
                  <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug tracking-tight text-stone-900 transition-colors group-hover:text-fuchsia-700">
                    {n.titulo}
                  </h3>
                  <p className="mt-4 flex items-center gap-1.5 border-t border-stone-100 pt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400">
                    <CalendarDays className="h-3 w-3" />
                    {formatFecha(n.fecha)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
