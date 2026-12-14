import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Globe, Newspaper, User } from 'lucide-react';
import { fetchJson } from '../../lib/api';
import { formatFecha, mediaUrl, slugify } from '../../lib/format';
import type { Noticia } from '../../types/Noticia';
import NotaSidebar from './NotaSidebar';
import SectionHeading from '../ui/SectionHeading';
import EmptyState from '../ui/EmptyState';
import Skeleton from '../ui/Skeleton';
import Chip from '../ui/Chip';

const AUTOPLAY_MS = 6000;

type Tab = 'nacional' | 'internacional';

export default function NewsSection() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('nacional');
  const [noticias, setNoticias] = useState<Noticia[]>([]);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [cardW, setCardW] = useState(0);
  const [perView, setPerView] = useState(3);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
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
        if (mounted) setNoticias([]);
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
    if (noticias.length > perView) {
      timerRef.current = setInterval(next, AUTOPLAY_MS);
    }
  }, [next, noticias.length, perView]);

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
      className="relative scroll-mt-header overflow-hidden border-t border-white/[0.06] bg-ink-950 py-20 sm:py-24"
    >
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 glow-brand opacity-40 blur-2xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 glow-gold opacity-20 blur-2xl" />

      <div className="container-page relative">
        <SectionHeading
          eyebrow="Actualidad"
          title={
            <>
              Últimas noticias <span className="text-gradient-brand italic">destacadas</span>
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
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/60 transition-colors hover:border-white/25 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={noticias.length === 0}
                aria-label="Siguiente"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/60 transition-colors hover:border-white/25 hover:text-white disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          }
        />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Chip active={tab === 'nacional'} onClick={() => setTab('nacional')}>
              Nacional
            </Chip>
            <Chip active={tab === 'internacional'} onClick={() => setTab('internacional')}>
              <Globe className="h-3 w-3" />
              Internacional
            </Chip>
          </div>
          <Link
            to="/noticias"
            className="group inline-flex items-center gap-1.5 text-[12px] font-semibold text-white/45 transition-colors hover:text-white"
          >
            Ver todas las noticias
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1.9fr_1fr]">
          {/* Carrusel */}
          <div className="min-w-0">
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-[16/10] w-full" />
                    <Skeleton className="h-4 w-4/5" rounded="rounded-full" />
                    <Skeleton className="h-4 w-3/5" rounded="rounded-full" />
                  </div>
                ))}
              </div>
            ) : noticias.length === 0 ? (
              <EmptyState
                icon={<Newspaper className="h-6 w-6" />}
                title="Sin noticias destacadas"
                description="Estamos preparando la próxima cobertura. Mientras tanto, puedes explorar el archivo completo."
                action={
                  <Link to="/noticias" className="btn btn-outline btn-md mt-2">
                    Ver archivo <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            ) : (
              <>
                <div className="overflow-hidden">
                  <div
                    ref={trackRef}
                    className="flex transition-transform duration-700 ease-smooth"
                    style={{ transform: `translateX(-${slide * cardW}px)` }}
                  >
                    {noticias.map((n) => (
                      <div
                        key={n.id}
                        className="w-full flex-none px-2.5 sm:w-1/2 lg:w-1/3"
                      >
                        <article
                          onClick={() => openNoticia(n)}
                          role="link"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') openNoticia(n);
                          }}
                          className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-900/70 transition-all duration-500 ease-smooth hover:-translate-y-1 hover:border-white/20 hover:bg-ink-900 hover:shadow-lift"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden">
                            <img
                              src={mediaUrl(n.imagen)}
                              alt={n.titulo}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.06]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/25 to-transparent opacity-90" />

                            {n.categoria ? (
                              <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ink-950/70 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-label text-white/85 backdrop-blur">
                                {n.categoria}
                              </span>
                            ) : null}

                            {tab === 'internacional' ? (
                              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-gold-300/30 bg-gold-500/15 px-2 py-1 text-[9px] font-bold uppercase tracking-label text-gold-200 backdrop-blur">
                                <Globe className="h-2.5 w-2.5" /> Global
                              </span>
                            ) : null}

                            <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 text-[10px] font-medium text-white/55">
                              <CalendarDays className="h-3 w-3" />
                              {formatFecha(n.fecha)}
                            </div>
                          </div>

                          <div className="flex flex-1 flex-col p-5">
                            <h3 className="line-clamp-3 font-display text-[17px] font-semibold leading-snug text-white transition-colors duration-300 group-hover:text-brand-200">
                              {n.titulo}
                            </h3>
                            {n.resumen ? (
                              <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-white/40">
                                {n.resumen}
                              </p>
                            ) : null}

                            <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                              <div className="flex min-w-0 items-center gap-2">
                                {n.autor_info?.avatar ? (
                                  <img
                                    src={mediaUrl(n.autor_info.avatar)}
                                    alt={n.autor_info.nombre || ''}
                                    className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                                  />
                                ) : (
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-gold-500 text-white">
                                    <User className="h-3 w-3" />
                                  </span>
                                )}
                                <span className="truncate text-[11px] text-white/50">
                                  {n.autor_info?.nombre || 'Redacción'}
                                </span>
                              </div>
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/40 transition-all duration-300 group-hover:border-brand-400/50 group-hover:text-brand-200">
                                <ArrowUpRight className="h-3.5 w-3.5" />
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
                        i === slide ? 'h-1.5 w-7 bg-brand-400' : 'h-1.5 w-1.5 bg-white/20 hover:bg-white/40',
                      ].join(' ')}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Notas de la redacción */}
          <aside className="lg:sticky lg:top-28">
            <div className="surface p-5 sm:p-6">
              <NotaSidebar />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
