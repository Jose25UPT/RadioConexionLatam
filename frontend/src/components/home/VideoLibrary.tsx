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
      className="relative overflow-hidden bg-gradient-to-b from-ink-100/70 via-ink-50 to-white py-16 sm:py-24"
    >
      <div className="pointer-events-none absolute -right-24 top-16 h-72 w-72 rounded-full bg-fuchsia-200/25 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 bottom-10 h-64 w-64 rounded-full bg-amber-200/25 blur-3xl" />

      <div className="container-page relative">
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
              className="group inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/70 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 backdrop-blur transition-all duration-300 hover:border-fuchsia-200 hover:text-fuchsia-700"
            >
              Ver todo <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          }
        />

        {/* Filtros: pestañas finas con contador real de resultados. */}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-x-6 border-b border-stone-200/80">
          <div className="flex flex-wrap gap-x-7 gap-y-0">
            {categories.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={[
                    '-mb-px border-b-2 pb-3 pt-1 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300',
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
          <span className="pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
            {loading ? 'Cargando…' : `${items.length} ${items.length === 1 ? 'nota' : 'notas'}`}
          </span>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} tone="light" className="aspect-[16/10] w-full" rounded="rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-stone-300/80 bg-white/60 px-6 py-14 text-center">
            <p className="text-sm font-medium text-stone-600">Todavía no hay publicaciones en esta categoría.</p>
            <Link
              to="/noticias"
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-fuchsia-700 hover:text-fuchsia-900"
            >
              Explorar el archivo <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div key={filter} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((n, i) => (
              <Link
                key={n.id}
                to={`/noticia/${n.slug || slugify(n.titulo)}`}
                style={{ animationDelay: `${Math.min(i, 5) * 45}ms` }}
                className="group relative block animate-fade-up overflow-hidden rounded-2xl border border-white/10 bg-ink-950 shadow-[0_22px_50px_-32px_rgba(30,11,51,0.65)] transition-all duration-300 ease-smooth hover:-translate-y-1.5 hover:shadow-[0_34px_70px_-36px_rgba(112,26,117,0.6)]"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={mediaUrl(n.imagen)}
                    alt={n.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/35 to-ink-950/5 transition-colors duration-500 group-hover:from-ink-950 group-hover:via-ink-950/45" />

                  <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white/90 backdrop-blur-md">
                      {n.categoria}
                    </span>
                    <span className="inline-flex translate-y-1 items-center gap-1.5 rounded-full bg-fuchsia-600/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white opacity-0 shadow-lg backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <Equalizer bars={3} className="h-2.5" />
                      Vista previa
                    </span>
                  </div>

                  <span className="absolute left-1/2 top-[42%] flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 scale-90 items-center justify-center rounded-full border border-white/40 bg-white/95 text-ink-950 opacity-0 shadow-[0_12px_30px_rgba(0,0,0,0.35)] transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </span>

                  <div className="absolute inset-x-4 bottom-4">
                    <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                      <CalendarDays className="h-3 w-3" />
                      {formatFecha(n.fecha)}
                    </p>
                    <h3 className="mt-1.5 line-clamp-2 font-display text-[16px] font-bold leading-snug tracking-tight text-white transition-colors duration-300 group-hover:text-gold-200">
                      {n.titulo}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
