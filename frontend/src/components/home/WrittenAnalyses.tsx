import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, mediaUrl, slugify, truncateWords } from '../../lib/format';
import { PHOTOS } from '../../lib/images';
import SectionHeading from '../ui/SectionHeading';

export default function WrittenAnalyses() {
  const { data } = useNoticias('', 6);
  const analyses = data.slice(0, 4);
  const [active, setActive] = useState(0);
  const current = analyses[active] ?? analyses[0];

  if (analyses.length < 2) return null;

  const currentHref = current ? `/noticia/${current.slug || slugify(current.titulo)}` : '/noticias';

  return (
    <section className="relative isolate overflow-clip bg-ink-950 py-16 text-white sm:py-24">
      <img
        src={PHOTOS.analyses}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="drift absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/88 to-ink-950/45" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-400/40 to-transparent" />
      <div className="grain pointer-events-none absolute inset-0" />

      <div className="container-page relative">
        <SectionHeading
          tone="dark"
          index="02"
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
          <div className="relative lg:sticky lg:top-24 lg:self-start">
            <div className="relative rounded-[26px] bg-gradient-to-br from-white/15 via-fuchsia-400/20 to-gold-300/15 p-px shadow-[0_50px_110px_-55px_rgba(0,0,0,0.95)]">
              <div key={current?.id} className="animate-page overflow-hidden rounded-[25px] bg-ink-950/85 backdrop-blur-md">
                <Link to={currentHref} className="group relative block aspect-video overflow-hidden bg-ink-900">
                  <img
                    src={mediaUrl(current?.imagen)}
                    alt={current?.titulo || 'Análisis'}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="sheen absolute inset-0" />

                  <span className="absolute left-4 top-4 rounded-full border border-gold-300/30 bg-gold-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-200 backdrop-blur">
                    {current?.categoria}
                  </span>

                  <span className="absolute inset-x-4 bottom-4 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-white/70">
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
                  <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300/80">
                    <span className="h-px w-6 bg-gold-300/50" />
                    Análisis de la semana
                  </p>
                  <h3 className="mt-3 line-clamp-4 font-display text-[22px] font-bold leading-[1.15] tracking-tight text-white sm:text-2xl">
                    {current?.titulo}
                  </h3>
                  <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-white/50">
                    {truncateWords(current?.resumen, 32)}
                  </p>

                  <div className="mt-5 flex items-center gap-2.5">
                    {current?.autor_info?.avatar ? (
                      <img
                        src={mediaUrl(current.autor_info.avatar)}
                        alt={current.autor_info.nombre || ''}
                        className="h-7 w-7 rounded-full object-cover ring-1 ring-white/15"
                      />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-700 text-[11px] font-bold text-white">
                        {(current?.autor_info?.nombre || 'R').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-white/80">
                        {current?.autor_info?.nombre || 'Redacción RCL'}
                      </p>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-white/55">
                        {formatFecha(current?.fecha)} · {Math.max(1, current?.tiempo_lectura ?? 1)} min de lectura
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <Link
                      to={currentHref}
                      className="group/cta inline-flex items-center gap-2 rounded-full bg-gold-300 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-950 transition-all duration-300 hover:bg-gold-200"
                    >
                      Leer completo
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/cta:translate-x-0.5" />
                    </Link>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                En esta edición
              </p>
              <span className="hidden h-px flex-1 bg-gradient-to-r from-white/15 to-transparent sm:block" />
            </div>

            <ul className="mt-4 space-y-2">
              {analyses.map((a, i) => {
                const isActive = i === active;
                return (
                  <li key={a.id} className="tune-in">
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
                          isActive ? 'text-gold-300' : 'text-white/55 group-hover:text-gold-300/70',
                        ].join(' ')}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="break-anywhere line-clamp-3 font-display text-[15px] font-bold leading-snug tracking-tight">
                          {a.titulo}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.12em] text-white/55">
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
