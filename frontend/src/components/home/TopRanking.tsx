import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Eye, Trophy } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, mediaUrl, slugify } from '../../lib/format';
import SectionHeading from '../ui/SectionHeading';
import Skeleton from '../ui/Skeleton';

/** Top de notas más leídas: da jerarquía y sensación de portal vivo. */
export default function TopRanking() {
  const { data, loading } = useNoticias('', 24);

  const top = [...data].sort((a, b) => (b.vistas || 0) - (a.vistas || 0)).slice(0, 5);

  if (!loading && top.length === 0) return null;

  return (
    <section id="ranking" className="relative overflow-hidden bg-ink-950 py-16 text-white sm:py-24">
      <div className="pointer-events-none absolute inset-0 dot-grid-dark opacity-30" />
      <div className="pointer-events-none absolute -left-28 top-8 h-72 w-72 rounded-full bg-fuchsia-700/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-gold-500/[0.08] blur-3xl" />
      <div className="absolute inset-x-0 top-0 h-px bg-brand-line" />

      <div className="container-page relative grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        {/* Introducción */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            tone="dark"
            index="03"
            eyebrow="Ranking"
            title={
              <>
                Lo más leído <span className="text-gold-300">de la semana</span>
              </>
            }
            description="Las notas que la comunidad está abriendo ahora mismo. Se ordena solo con las visitas."
          />

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-fuchsia-200">
              <span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-fuchsia-400" />
              Top 5 en vivo
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
              Actualizado con cada visita
            </span>
          </div>

          <Link
            to="/noticias"
            className="group mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70 transition-all duration-300 hover:border-gold-300/50 hover:bg-gold-300/[0.08] hover:text-gold-200"
          >
            Ver todas las noticias
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>

          <Link
            to="/fans-choice-resultados"
            className="group mt-10 flex items-center gap-4 rounded-2xl border border-gold-300/20 bg-gradient-to-r from-gold-300/[0.08] to-transparent p-4 transition-all duration-300 hover:border-gold-300/40 hover:from-gold-300/[0.12]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-300/25 bg-gold-300/10 text-gold-300">
              <Trophy className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300/80">Fans Choice</p>
              <p className="mt-0.5 truncate text-[13px] font-semibold text-white/90">Mira cómo va la votación</p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-gold-300/60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Lista */}
        <div className="relative">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} tone="dark" className="h-[104px] w-full" rounded="rounded-2xl" />
              ))}
            </div>
          ) : (
            <ol className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {top.map((n, i) => (
                <li key={n.id}>
                  <Link
                    to={`/noticia/${n.slug || slugify(n.titulo)}`}
                    className={[
                      'group relative flex items-center gap-4 py-4 transition-colors duration-300 sm:gap-5 sm:px-3',
                      i === 0 ? 'bg-gold-300/[0.04]' : 'hover:bg-white/[0.035]',
                    ].join(' ')}
                  >
                    {i === 0 ? (
                      <span className="absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b from-gold-300 to-fuchsia-500" />
                    ) : null}

                    <span
                      aria-hidden="true"
                      className={[
                        'w-9 shrink-0 text-center font-display text-[26px] font-bold leading-none tracking-tighter sm:w-12 sm:text-[32px]',
                        i === 0 ? 'text-gold-300' : 'numeral-ghost',
                      ].join(' ')}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>

                    <div className="relative hidden h-[68px] w-[104px] shrink-0 overflow-hidden rounded-xl border border-white/10 sm:block">
                      <img
                        src={mediaUrl(n.imagen)}
                        alt={n.titulo}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.08]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-950/60 to-transparent" />
                      {i === 0 ? (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-gold-300 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-ink-950">
                          N.º 1
                        </span>
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.15em] text-white/35">
                        <span className="text-fuchsia-300/80">{n.categoria}</span>
                        <span className="h-2.5 w-px bg-white/15" />
                        {formatFecha(n.fecha)}
                      </p>
                      <h3
                        className={[
                          'mt-1 line-clamp-2 font-display font-bold leading-snug tracking-tight transition-colors duration-300',
                          i === 0
                            ? 'text-[17px] text-white sm:text-[19px]'
                            : 'text-[15px] text-white/85 group-hover:text-white sm:text-base',
                        ].join(' ')}
                      >
                        {n.titulo}
                      </h3>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tabular-nums text-white/35">
                        <Eye className="h-3 w-3" />
                        {n.vistas ?? 0}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-white/30 transition-all duration-300 group-hover:border-gold-300/40 group-hover:bg-gold-300/10 group-hover:text-gold-200">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
