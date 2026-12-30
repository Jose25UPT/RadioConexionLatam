import { Link } from 'react-router-dom';
import { ArrowRight, Play, Radio as RadioIcon } from 'lucide-react';
import { useNoticias } from '../../lib/useNoticias';
import { formatFecha, mediaUrl, slugify, truncateWords } from '../../lib/format';
import { hasVideo } from '../../lib/text';
import { requestPlay } from '../../lib/socials';
import { PHOTOS } from '../../lib/images';
import Equalizer from '../ui/Equalizer';
import LiveDot from '../ui/LiveDot';
import Skeleton from '../ui/Skeleton';
import SignalWave from './SignalWave';

export default function Hero() {
  const { data, loading } = useNoticias('destacada=true', 1);
  const latest = data[0];
  const href = latest ? `/noticia/${latest.slug || slugify(latest.titulo)}` : '/noticias';

  return (
    <section className="relative isolate overflow-clip bg-ink-950 text-white">
      {/* Fondo: Akihabara de noche, atenuado con la paleta de la casa. */}
      <img
        src={PHOTOS.hero}
        alt=""
        aria-hidden="true"
        loading="eager"
        className="drift absolute inset-0 h-full w-full object-cover object-center opacity-65"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/80 to-purple-950/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-transparent to-ink-950/45" />
      <div className="pointer-events-none absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="grain pointer-events-none absolute inset-0" />
      <SignalWave />

      <div className="container-page relative pb-28 pt-14 sm:pb-32 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
          <div className="max-w-xl">
            <div className="flex items-center gap-3">
              <LiveDot label="En vivo" size="sm" />
              <span className="h-3 w-px bg-white/20" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
                Radio · Anime · Cultura pop
              </span>
            </div>

            <h1 className="mt-6 line-clamp-5 pb-1 text-[2.3rem] font-bold leading-[1.03] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              {latest?.titulo || 'La escena otaku, sin filtro.'}
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/60">
              {latest?.resumen
                ? truncateWords(latest.resumen, 26)
                : 'Noticias, reseñas y recomendaciones para quienes viven el anime y la cultura pop.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={requestPlay} className="btn btn-gold btn-lg">
                <RadioIcon className="h-4 w-4" />
                Escuchar en vivo
              </button>
              <Link
                to={href}
                className="btn btn-lg border border-white/20 bg-white/5 text-white backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10"
              >
                {latest ? 'Leer la nota' : 'Ver noticias'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {latest && (
              <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                {latest.categoria}
                <span className="mx-2.5 text-white/55">/</span>
                {formatFecha(latest.fecha)}
              </p>
            )}
          </div>

          {/* Pieza principal 16:9 */}
          <div className="group">
            <Link
              to={href}
              className="relative block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_50px_120px_-45px_rgba(217,70,239,0.55)]"
            >
              <div className="relative aspect-video overflow-hidden">
                {loading ? (
                  <Skeleton tone="dark" className="h-full w-full" rounded="rounded-none" />
                ) : latest ? (
                  <>
                    <img
                      src={mediaUrl(latest.imagen)}
                      alt={latest.titulo}
                      loading="eager"
                      className="h-full w-full object-cover transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />

                    {hasVideo(latest.contenido) ? (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-ink-950 shadow-2xl transition-transform duration-300 group-hover:scale-105">
                          <Play className="ml-1 h-6 w-6 fill-current" />
                        </span>
                      </span>
                    ) : null}

                    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/85 opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
                      <Equalizer bars={4} className="h-2.5" />
                      Vista previa
                    </span>
                  </>
                ) : (
                  <div className="relative h-full w-full">
                    <img
                      src={PHOTOS.analyses}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      className="h-full w-full object-cover opacity-80 transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/20 to-transparent" />
                    <div className="absolute inset-x-5 bottom-5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
                        Radio Conexión Latam
                      </p>
                      <p className="mt-1 font-display text-lg font-bold leading-snug text-white">
                        Anime, radio y cultura pop.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Link>
            <p className="mt-3 text-right text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
              Última publicación
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
