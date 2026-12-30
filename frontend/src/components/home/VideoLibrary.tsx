import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, Play } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, mediaUrl, slugify } from '../../lib/format';
import { hasVideo, truncateWords } from '../../lib/text';
import SectionHeading from '../ui/SectionHeading';
import LoadError from '../ui/LoadError';
import Skeleton from '../ui/Skeleton';
import Equalizer from '../ui/Equalizer';

export default function VideoLibrary() {
  const { data, loading, error } = useNoticias('', 13);
  const [filter, setFilter] = useState('Todas');

  const categories = useMemo(() => {
    const set = new Set(data.map((n) => n.categoria).filter(Boolean));
    return ['Todas', ...Array.from(set).slice(0, 5)];
  }, [data]);

  const items = useMemo(
    () => (filter === 'Todas' ? data : data.filter((n) => n.categoria === filter)),
    [data, filter],
  );

  const [lead, ...rest] = items;

  return (
    <section
      id="biblioteca"
      className="relative overflow-clip bg-gradient-to-b from-ink-100/60 via-white to-white py-16 sm:py-24"
    >
      <div className="pointer-events-none absolute -right-32 top-10 h-80 w-80 rounded-full bg-fuchsia-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-200/25 blur-3xl" />

      <div className="container-page relative">
        <SectionHeading
          index="01"
          eyebrow="Cartelera"
          title={
            <>
              Lo último en <span className="text-fuchsia-700">pantalla</span>
            </>
          }
          description="Estrenos, coberturas y especiales. Elige una categoría y entra directo."
          action={
            <Link
              to="/noticias"
              className="group inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 shadow-sm backdrop-blur transition-all duration-300 hover:border-fuchsia-300 hover:text-fuchsia-700"
            >
              Ver todo
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          }
        />

        {/* Filtros */}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-y border-stone-200/80 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={[
                    'rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-300',
                    active
                      ? 'border-fuchsia-600 bg-fuchsia-600 text-white shadow-[0_12px_26px_-16px_rgba(192,38,211,0.9)]'
                      : 'border-stone-200 bg-white/70 text-stone-500 hover:border-fuchsia-300 hover:text-fuchsia-700',
                  ].join(' ')}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            {error ? '' : loading ? 'Cargando…' : `${items.length} ${items.length === 1 ? 'nota' : 'notas'}`}
          </span>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[240px]">
            <Skeleton tone="light" className="h-[320px] w-full sm:col-span-2 lg:row-span-2 lg:h-full" rounded="rounded-2xl" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} tone="light" className="h-[240px] w-full" rounded="rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-8">
            <LoadError />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-stone-300/80 bg-white/60 px-6 py-14 text-center">
            <p className="text-sm font-medium text-stone-600">Todavía no hay publicaciones en esta categoría.</p>
            <Link
              to="/noticias"
              className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-fuchsia-700 hover:text-fuchsia-900"
            >
              Explorar el archivo <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div key={filter} className="animate-page mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:auto-rows-[240px]">
            {/* Pieza principal */}
            <Link
              to={`/noticia/${lead.slug || slugify(lead.titulo)}`}
              className={[
                'neon-on group relative block overflow-hidden rounded-2xl border border-ink-950/10 bg-ink-950 shadow-[0_30px_70px_-40px_rgba(30,11,51,0.75)] transition-all duration-500 ease-smooth hover:-translate-y-1 hover:shadow-[0_44px_90px_-42px_rgba(112,26,117,0.75)]',
                rest.length ? 'col-span-2 lg:row-span-2' : 'col-span-full lg:row-span-2',
              ].join(' ')}
            >
              <div className="relative h-[320px] overflow-hidden sm:h-full">
                <img
                  src={mediaUrl(lead.imagen)}
                  alt={lead.titulo}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.05]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-ink-950/5" />
                <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-900/25 via-transparent to-transparent" />
                <div className="sheen absolute inset-0" />
                <div className="poster-frame absolute inset-0 rounded-2xl" />

                <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-3 sm:inset-x-6 sm:top-6">
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/30 bg-gold-400/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-200 backdrop-blur-md">
                    <span className="h-1 w-1 rounded-full bg-gold-300" />
                    Destacado
                  </span>
                  {lead.categoria ? (
                    <span className="rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">
                      {lead.categoria}
                    </span>
                  ) : null}
                </div>

                {hasVideo(lead.contenido) ? (
                  <span className="absolute left-1/2 top-[38%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 scale-90 items-center justify-center rounded-full border border-white/50 bg-white/95 text-ink-950 opacity-0 shadow-[0_18px_40px_rgba(0,0,0,0.45)] transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>
                ) : null}

                <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6">
                  <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
                    <CalendarDays className="h-3 w-3" />
                    {formatFecha(lead.fecha)}
                    <span className="h-3 w-px bg-white/20" />
                    <Equalizer bars={3} className="h-2.5 opacity-70" />
                    En portada
                  </p>
                  <h3 className="mt-2 line-clamp-3 font-display text-[22px] font-bold leading-[1.12] tracking-tight text-white sm:text-[26px] lg:text-[30px]">
                    {lead.titulo}
                  </h3>
                  {lead.resumen ? (
                    <p className="mt-2 hidden max-w-lg text-[13px] leading-relaxed text-white/55 sm:line-clamp-2">
                      {truncateWords(lead.resumen, 26)}
                    </p>
                  ) : null}
                  <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur transition-colors duration-300 group-hover:bg-gold-300 group-hover:text-ink-950">
                    Leer la nota
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </Link>

            {/* Retícula secundaria */}
            {rest.map((n, i) => (
              <Link
                key={n.id}
                to={`/noticia/${n.slug || slugify(n.titulo)}`}
                className="neon-on group relative block overflow-hidden rounded-2xl border border-ink-950/10 bg-ink-950 shadow-[0_18px_44px_-32px_rgba(30,11,51,0.7)] transition-all duration-500 ease-smooth hover:-translate-y-1 hover:shadow-[0_30px_60px_-34px_rgba(112,26,117,0.65)]"
              >
                <div className="relative h-[240px] overflow-hidden lg:h-full">
                  <img
                    src={mediaUrl(n.imagen)}
                    alt={n.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.07]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/5" />
                  <div className="sheen absolute inset-0" />
                  <div className="poster-frame absolute inset-0 rounded-2xl" />

                  <span
                    aria-hidden="true"
                    className="numeral-ghost absolute hidden sm:block -right-1 -top-3 font-display text-[52px] font-bold leading-none tracking-tighter"
                  >
                    {String(i + 2).padStart(2, '0')}
                  </span>

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">
                      {n.categoria}
                    </span>
                    <span className="inline-flex translate-y-1 items-center gap-1.5 rounded-full bg-fuchsia-600/90 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white opacity-0 shadow-lg backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <Equalizer bars={3} className="h-2" />
                      Ver
                    </span>
                  </div>

                  <div className="absolute inset-x-3 bottom-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">
                      <CalendarDays className="h-2.5 w-2.5" />
                      {formatFecha(n.fecha)}
                    </p>
                    <h3 className="mt-1 line-clamp-3 text-shadow-hero sm:line-clamp-2 font-display text-[14px] font-bold leading-snug tracking-tight text-white transition-colors duration-300 group-hover:text-gold-200">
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
