import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Play } from 'lucide-react';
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

  return (
    <section className="relative isolate overflow-hidden bg-ink-950 py-16 text-white sm:py-24">
      <img
        src={PHOTOS.analyses}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-[0.16]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/92 to-ink-950/60" />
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

        <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Pieza fija */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_40px_90px_-50px_rgba(0,0,0,0.9)] backdrop-blur-sm">
              <div className="relative aspect-video overflow-hidden bg-ink-900">
                <img
                  src={mediaUrl(current?.imagen)}
                  alt={current?.titulo || 'Análisis'}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />

                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-ink-950 shadow-xl">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>
                </span>

                <span className="absolute left-4 top-4 rounded-full bg-black/45 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
                  {current?.categoria}
                </span>
              </div>

              <div className="p-6">
                <h3 className="font-display text-lg font-bold leading-snug tracking-tight text-white">
                  {current?.titulo}
                </h3>
                <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-white/50">
                  {truncateWords(current?.resumen, 22)}
                </p>
                {current ? (
                  <Link
                    to={`/noticia/${current.slug || slugify(current.titulo)}`}
                    className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-gold-300 transition-colors hover:text-gold-200"
                  >
                    Leer el análisis <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          {/* Índice */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/30">
              En esta edición
            </p>

            <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
              {analyses.map((a, i) => {
                const isActive = i === active;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      className={[
                        'group flex w-full items-start gap-4 py-5 text-left transition-colors duration-300',
                        isActive ? 'text-white' : 'text-white/55 hover:text-white/85',
                      ].join(' ')}
                    >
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
                        <span className="mt-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-white/30">
                          <CalendarDays className="h-3 w-3" /> {formatFecha(a.fecha)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <Link
              to="/noticias"
              className="mt-6 inline-flex items-center gap-1.5 text-[12px] font-semibold text-white/45 transition-colors hover:text-white"
            >
              Todos los análisis <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
