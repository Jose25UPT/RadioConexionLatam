import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock, Play } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, mediaUrl, slugify, truncateWords } from '../../lib/format';
import { PHOTOS } from '../../lib/images';
import SectionHeading from '../ui/SectionHeading';

export default function WrittenAnalyses() {
  const { data } = useNoticias('', 6);
  const analyses = data.slice(0, 4);
  const [active, setActive] = useState(0);
  const current = analyses[active] ?? analyses[0];

  if (!analyses.length) return null;

  const currentHref = current ? `/noticia/${current.slug || slugify(current.titulo)}` : '/noticias';

  return (
    <section className="relative isolate overflow-hidden bg-ink-950 py-16 text-white sm:py-24">
      <img
        src={PHOTOS.analyses}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/88 to-ink-950/45" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-400/40 to-transparent" />
      <div className="grain pointer-events-none absolute inset-0" />

      <div className="container-page relative">
        <SectionHeading
          tone="dark"
          eyebrow="Análisis escritos"
          title={
            <>
              El video se queda. <span className="text-gold-300">Tú lees.</span>
            </>
          }
          description="Textos largos para acompañar la nota. El reproductor no se mueve mientras bajas."
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
          {/* Pieza fija */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[26px] bg-gradient-to-br from-white/15 via-fuchsia-400/20 to-gold-300/15 p-px shadow-[0_50px_110px_-55px_rgba(0,0,0,0.95)]">
              <div className="overflow-hidden rounded-[25px] bg-ink-950/85 backdrop-blur-md">
                <Link to={currentHref} className="group relative block aspect-video overflow-hidden bg-ink-900">
                  <img
                    src={mediaUrl(current?.imagen)}
                    alt={current?.titulo || 'Análisis'}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                  <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink-950 shadow-xl transition-transform duration-300 group-hover:scale-105">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>

                  <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
                    {current?.categoria}
                  </span>

                  <span className="absolute inset-x-4 bottom-4 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.14em] text-white/70">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3 w-3" />
                      {formatFecha(current?.fecha)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 backdrop-blur">
                      <Clock className="h-3 w-3" />
                      {Math.max(1, current?.tiempo_lectura ?? 1)} min
                    </span>
                  </span>
                </Link>

                <div className="p-6 sm:p-7">
                  <h3 className="font-display text-xl font-bold leading-snug tracking-tight text-white">
                    {current?.titulo}
                  </h3>
                  <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-white/50">
                    {truncateWords(current?.resumen, 24)}
                  </p>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <Link
                      to={currentHref}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-gold-300 transition-colors hover:text-gold-200"
                    >
                      Leer el análisis <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/30">
                      {String(active + 1).padStart(2, '0')} / {String(analyses.length).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Índice */}
          <div>
            <div className="flex items-center justify-between gap-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                En esta edición
              </p>
              <span className="hidden h-px flex-1 bg-gradient-to-r from-white/15 to-transparent sm:block" />
            </div>

            <ul className="mt-4 space-y-2">
              {analyses.map((a, i) => {
                const isActive = i === active;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      className={[
                        'group relative flex w-full items-start gap-4 rounded-2xl border px-4 py-5 text-left transition-all duration-300',
                        isActive
                          ? 'border-white/15 bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'border-transparent text-white/55 hover:border-white/[0.06] hover:bg-white/[0.03] hover:text-white/85',
                      ].join(' ')}
                    >
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-7 w-[2px] -translate-y-1/2 rounded-full bg-gradient-to-b from-fuchsia-400 to-gold-300"
                        />
                      ) : null}

                      <span
                        className={[
                          'mt-0.5 w-7 shrink-0 font-display text-[11px] font-bold tabular-nums transition-colors duration-300',
                          isActive ? 'text-gold-300' : 'text-white/25 group-hover:text-gold-300/70',
                        ].join(' ')}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[15px] font-bold leading-snug tracking-tight">
                          {a.titulo}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.12em] text-white/35">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3 w-3" /> {formatFecha(a.fecha)}
                          </span>
                          {a.categoria ? <span className="text-gold-300/70">{a.categoria}</span> : null}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <Link
              to="/noticias"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60 transition-all duration-300 hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
            >
              Todos los análisis <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
