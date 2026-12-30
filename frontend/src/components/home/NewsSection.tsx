import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock, Globe, Newspaper, User } from 'lucide-react';
import { fetchJson } from '../../lib/api';
import { formatFecha, mediaUrl, slugify } from '../../lib/format';
import type { Noticia } from '../../types/Noticia';
import NotaSidebar from './NotaSidebar';
import SectionHeading from '../ui/SectionHeading';
import EmptyState from '../ui/EmptyState';
import LoadError from '../ui/LoadError';
import Skeleton from '../ui/Skeleton';
import Chip from '../ui/Chip';

const AUTOPLAY_MS = 6000;

type Tab = 'nacional' | 'internacional';

export default function NewsSection() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('nacional');
  const [noticias, setNoticias] = useState<Noticia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(0);
  const [slide, setSlide] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [cardW, setCardW] = useState(0);
  const [perView, setPerView] = useState(3);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(false);
    setSlide(0);
    const filtro =
      tab === 'nacional'
        ? '/api/noticias/?destacada=true&es_internacional=false&limite=9'
        : '/api/noticias/?destacada=true&es_internacional=true&limite=9';
    (async () => {
      try {
        const data = await fetchJson<Noticia[]>(filtro);
        if (!mounted) return;
        const ordenadas = (Array.isArray(data) ? data : [])
          .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
          .slice(0, 9);
        setNoticias(ordenadas);
      } catch {
        if (mounted) {
          setNoticias([]);
          setError(true);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [tab]);

  // Medir el ancho real de una tarjeta y cuántas caben
  const measure = useCallback(() => {
    if (!trackRef.current) return;
    const card = trackRef.current.children[0] as HTMLElement | undefined;
    if (!card) return;
    setCardW(card.offsetWidth);
    const containerW = trackRef.current.parentElement?.offsetWidth ?? 0;
    const pv = containerW > 0 ? Math.round(containerW / card.offsetWidth) : 1;
    setPerView(Math.max(1, pv));
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current?.parentElement) ro.observe(trackRef.current.parentElement);
    return () => ro.disconnect();
  }, [noticias, measure]);

  const maxSlide = Math.max(0, noticias.length - perView);

  const go = useCallback(
    (idx: number) => setSlide(Math.max(0, Math.min(idx, maxSlide))),
    [maxSlide],
  );

  const next = useCallback(() => go(slide >= maxSlide ? 0 : slide + 1), [slide, maxSlide, go]);
  const prev = useCallback(() => go(slide <= 0 ? maxSlide : slide - 1), [slide, maxSlide, go]);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (noticias.length > perView && !paused && !calm) {
      timerRef.current = setInterval(next, AUTOPLAY_MS);
    }
  }, [next, noticias.length, perView, paused]);

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [resetTimer]);

  const handleDot = (i: number) => {
    go(i);
    resetTimer();
  };
  const handlePrev = () => {
    prev();
    resetTimer();
  };
  const handleNext = () => {
    next();
    resetTimer();
  };

  const openNoticia = (n: Noticia) => navigate(`/noticia/${n.slug || slugify(n.titulo)}`);

  const dots = Array.from({ length: maxSlide + 1 }, (_, i) => i);

  return (
    <section
      id="noticias"
      className="relative scroll-mt-header overflow-clip border-t border-stone-100 bg-gradient-to-b from-ink-50/60 via-white to-amber-50/60 py-20 sm:py-24"
    >
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-fuchsia-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-amber-200/25 blur-3xl" />

      <div className="container-page relative">
        <SectionHeading
          index="04"
          eyebrow="Actualidad"
          title={
            <>
              Últimas noticias{' '}
              <span className="bg-gradient-to-r from-fuchsia-700 via-purple-700 to-amber-600 bg-clip-text italic text-transparent">
                destacadas
              </span>
            </>
          }
          description="Lo que importa en la escena nacional e internacional, seleccionado por nuestra redacción."
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={noticias.length === 0}
                aria-label="Anterior"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 transition-colors hover:border-amber-300 hover:text-amber-700 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={noticias.length === 0}
                aria-label="Siguiente"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 transition-colors hover:border-amber-300 hover:text-amber-700 disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          }
        />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Chip tone="light" active={tab === 'nacional'} onClick={() => setTab('nacional')}>
              Nacional
            </Chip>
            <Chip tone="light" active={tab === 'internacional'} onClick={() => setTab('internacional')}>
              <Globe className="h-3 w-3" />
              Internacional
            </Chip>
          </div>
          <Link
            to="/noticias"
            className="group inline-flex items-center gap-1.5 text-[12px] font-semibold text-stone-500 transition-colors hover:text-fuchsia-700"
          >
            Ver todas las noticias
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1.75fr_1fr]">
          {/* Carrusel */}
          <div className="min-w-0">
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 2 }, (_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton tone="light" className="aspect-[16/10] w-full" />
                    <Skeleton tone="light" className="h-4 w-4/5" rounded="rounded-full" />
                    <Skeleton tone="light" className="h-4 w-3/5" rounded="rounded-full" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <LoadError />
            ) : noticias.length === 0 ? (
              <EmptyState
                tone="light"
                icon={<Newspaper className="h-6 w-6" />}
                title="Sin noticias destacadas"
                description="Estamos preparando la próxima cobertura. Mientras tanto, puedes explorar el archivo completo."
                action={
                  <Link to="/noticias" className="btn btn-outline-light btn-md mt-2">
                    Ver archivo <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            ) : (
              <>
                <div
                  className="reveal touch-pan-y overflow-hidden"
                  onMouseEnter={() => setPaused(true)}
                  onMouseLeave={() => setPaused(false)}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  onTouchStart={(e) => {
                    touchX.current = e.touches[0].clientX;
                  }}
                  onTouchEnd={(e) => {
                    const moved = e.changedTouches[0].clientX - touchX.current;
                    if (Math.abs(moved) > 45) (moved < 0 ? handleNext : handlePrev)();
                  }}
                >
                  <div
                    ref={trackRef}
                    className="flex transition-transform duration-700 ease-smooth"
                    style={{ transform: `translateX(-${slide * cardW}px)` }}
                  >
                    {noticias.map((n) => (
                      <div
                        key={n.id}
                        className={[
                          'flex-none px-2.5',
                          noticias.length === 1 ? 'w-full' : 'w-full sm:w-1/2',
                        ].join(' ')}
                      >
                        <article
                          onClick={() => openNoticia(n)}
                          role="link"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') openNoticia(n);
                          }}
                          className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[22px] border border-stone-200/80 bg-white shadow-[0_18px_50px_-40px_rgba(120,53,15,0.55)] transition-all duration-500 ease-smooth hover:-translate-y-1.5 hover:border-amber-200 hover:shadow-[0_36px_70px_-34px_rgba(146,64,14,0.38)]"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden">
                            <img
                              src={mediaUrl(n.imagen)}
                              alt={n.titulo}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.06]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
                            <div className="sheen absolute inset-0" />

                            {n.categoria ? (
                              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-label text-stone-700 shadow-sm backdrop-blur">
                                <span className="h-1 w-1 rounded-full bg-fuchsia-500" />
                                {n.categoria}
                              </span>
                            ) : null}

                            {tab === 'internacional' ? (
                              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-2 py-1 text-[10px] font-bold uppercase tracking-label text-white">
                                <Globe className="h-2.5 w-2.5" /> Global
                              </span>
                            ) : null}

                            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-[11px] font-medium text-white/85">
                              <span className="inline-flex items-center gap-1.5">
                                <CalendarDays className="h-3 w-3" />
                                {formatFecha(n.fecha)}
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-2 py-0.5 backdrop-blur">
                                <Clock className="h-2.5 w-2.5" />
                                {Math.max(1, n.tiempo_lectura ?? 2)} min
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-1 flex-col p-5 sm:p-6">
                            <h3 className="line-clamp-3 font-display text-[19px] font-bold leading-[1.2] tracking-tight text-stone-900 transition-colors duration-300 group-hover:text-fuchsia-700">
                              {n.titulo}
                            </h3>
                            {n.resumen ? (
                              <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-stone-500">
                                {n.resumen}
                              </p>
                            ) : null}

                            <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                              <div className="flex min-w-0 items-center gap-2">
                                {n.autor_info?.avatar ? (
                                  <img
                                    src={mediaUrl(n.autor_info.avatar)}
                                    alt={n.autor_info.nombre || ''}
                                    className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-stone-200"
                                  />
                                ) : (
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white">
                                    <User className="h-3 w-3" />
                                  </span>
                                )}
                                <span className="truncate text-[11px] text-stone-500">
                                  {n.autor_info?.nombre || 'Redacción'}
                                </span>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-stone-500 transition-colors duration-300 group-hover:text-fuchsia-700">
                                Leer
                                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                              </span>
                            </div>
                          </div>
                        </article>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Paginación */}
                <div className="mt-8 flex items-center justify-center gap-2">
                  {dots.map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleDot(i)}
                      aria-label={`Ir al grupo ${i + 1}`}
                      className={[
                        'rounded-full transition-all duration-300',
                        i === slide ? 'h-1.5 w-7 bg-fuchsia-500' : 'h-1.5 w-1.5 bg-stone-300 hover:bg-stone-400',
                      ].join(' ')}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Notas de la redacción */}
          <aside className="lg:sticky lg:top-28">
            <div className="rounded-[26px] border border-stone-200/80 bg-gradient-to-b from-white to-amber-50/40 p-5 shadow-[0_24px_55px_-42px_rgba(120,53,15,0.4)] sm:p-6">
              <NotaSidebar />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
