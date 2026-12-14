import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Globe,
  LayoutGrid,
  List,
  Search,
  Share2,
  Sparkles,
  Star,
  Tag,
  User,
  X,
} from 'lucide-react';

import type { Noticia as NoticiaTipo } from '../types/Noticia';
import { fetchJson } from '../lib/api';
import { formatFecha, mediaUrl, slugify } from '../lib/format';
import { truncateWords } from '../lib/text';
import Chip from '../components/ui/Chip';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';

const CATEGORIA_TODAS = 'Todas';
const PER_PAGE = 9;

type Vista = 'grid' | 'list';
type Orden = 'fecha' | 'popularidad' | 'vistas';

function CategoriaIcon({ nombre, className = 'h-3.5 w-3.5' }: { nombre?: string; className?: string }) {
  const n = (nombre || '').toLowerCase();
  if (n.includes('ghibli') || n.includes('cine')) return <Film className={className} />;
  if (n.includes('anál') || n.includes('anal')) return <BookOpen className={className} />;
  if (n.includes('evento')) return <CalendarDays className={className} />;
  if (n.includes('review') || n.includes('reseña')) return <Star className={className} />;
  return <Tag className={className} />;
}

export default function AllNewsModern() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIA_TODAS);
  const [viewMode, setViewMode] = useState<Vista>('grid');
  const [sortBy, setSortBy] = useState<Orden>('fecha');
  const [currentPage, setCurrentPage] = useState(1);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [allNews, setAllNews] = useState<NoticiaTipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    allNews.forEach((n) => n.categoria && set.add(n.categoria));
    return [CATEGORIA_TODAS, ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [allNews]);

  const filteredNews = useMemo(
    () =>
      allNews
        .filter((noticia) => {
          const s = searchTerm.trim().toLowerCase();
          const matchesSearch =
            !s ||
            (noticia.titulo ?? '').toLowerCase().includes(s) ||
            (noticia.contenido ?? '').toLowerCase().includes(s);
          const matchesCategory =
            selectedCategory === CATEGORIA_TODAS || noticia.categoria === selectedCategory;
          return matchesSearch && matchesCategory;
        })
        .sort((a, b) => {
          switch (sortBy) {
            case 'popularidad':
              return b.likes + b.comentarios + b.compartidos - (a.likes + a.comentarios + a.compartidos);
            case 'vistas':
              return b.vistas - a.vistas;
            default:
              return new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
          }
        }),
    [allNews, searchTerm, selectedCategory, sortBy],
  );

  const totalPages = Math.max(1, Math.ceil(filteredNews.length / PER_PAGE));
  const startIndex = (currentPage - 1) * PER_PAGE;
  const currentNews = filteredNews.slice(startIndex, startIndex + PER_PAGE);

  const trending = useMemo(() => {
    return [...allNews]
      .sort((a, b) => b.likes + b.comentarios + b.compartidos - (a.likes + a.comentarios + a.compartidos))
      .slice(0, 10)
      .map((n) => ({
        id: n.id,
        titulo: n.titulo,
        categoria: n.categoria,
        slug: n.slug || slugify(n.titulo),
      }));
  }, [allNews]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const noticias = await fetchJson<NoticiaTipo[]>('/api/noticias/?limite=60');
        if (!mounted) return;
        setAllNews(Array.isArray(noticias) ? noticias : []);
      } catch {
        if (mounted) setAllNews([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const toggle = () => setShowScrollTop(window.scrollY > 480);
    window.addEventListener('scroll', toggle, { passive: true });
    return () => window.removeEventListener('scroll', toggle);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, sortBy]);

  const openNews = (noticia: NoticiaTipo) => {
    navigate(`/noticia/${noticia.slug || slugify(noticia.titulo)}`);
  };

  const handleShare = async (e: React.MouseEvent, noticia: NoticiaTipo) => {
    e.stopPropagation();
    const slug = noticia.slug || slugify(noticia.titulo);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/noticia/${slug}`);
      setCopiedId(noticia.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* silencioso */
    }
  };

  const limpiar = () => {
    setSearchTerm('');
    setSelectedCategory(CATEGORIA_TODAS);
    setSortBy('fecha');
  };

  const shareButton = (noticia: NoticiaTipo, compact = false) => (
    <button
      type="button"
      onClick={(e) => handleShare(e, noticia)}
      title="Copiar enlace"
      className={[
        'inline-flex items-center gap-1.5 rounded-full border border-white/10 text-white/45 transition-colors hover:border-white/25 hover:text-white',
        compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]',
      ].join(' ')}
    >
      {copiedId === noticia.id ? (
        <>
          <Check className="h-3 w-3 text-gold-300" /> Copiado
        </>
      ) : (
        <>
          <Share2 className="h-3 w-3" /> Compartir
        </>
      )}
    </button>
  );

  return (
    <div className="relative pb-24">
      <Helmet>
        <title>Noticias | Radio Conexión Latam</title>
        <meta name="description" content="Noticias, reseñas y análisis de anime, cultura pop y actualidad en Latinoamérica." />
      </Helmet>

      <div className="pointer-events-none absolute -right-40 top-0 h-96 w-96 glow-brand opacity-25 blur-3xl" />

      {/* Cabecera */}
      <section className="container-page relative pt-10 sm:pt-14">
        <div className="flex flex-col gap-6 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" />
                <span className="text-[10px] font-semibold uppercase tracking-label text-white/55">
                  Actualizado en tiempo real
                </span>
              </span>
            </div>
            <h1 className="title-display text-4xl sm:text-5xl lg:text-6xl">
              Noticias <span className="text-gradient-brand italic">& análisis</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/45">
              Reseñas, tendencias y todo lo que ocurre en la escena otaku y la cultura pop de la región.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 text-center">
              <p className="font-display text-2xl font-semibold text-white">{filteredNews.length}</p>
              <p className="text-[10px] font-semibold uppercase tracking-label text-white/30">Artículos</p>
            </div>
          </div>
        </div>
      </section>

      {/* Tendencias */}
      {trending.length > 0 ? (
        <section className="container-page relative pt-6">
          <div className="flex items-center gap-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] py-3 pl-4">
            <span className="inline-flex shrink-0 items-center gap-2 text-[10px] font-bold uppercase tracking-label text-gold-300">
              <Sparkles className="h-3.5 w-3.5" /> Tendencias
            </span>
            <span className="h-4 w-px shrink-0 bg-white/10" />
            <div className="marquee flex-1">
              <div className="marquee-track gap-8">
                {[0, 1].map((rep) => (
                  <div key={rep} className="flex items-center gap-8 pr-8" aria-hidden={rep === 1}>
                    {trending.map((t) => (
                      <button
                        key={`${rep}-${t.id}`}
                        type="button"
                        onClick={() => navigate(`/noticia/${t.slug}`)}
                        className="group flex shrink-0 items-center gap-3"
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-label text-white/40">
                          <CategoriaIcon nombre={t.categoria} className="h-2.5 w-2.5" />
                          {t.categoria}
                        </span>
                        <span className="whitespace-nowrap text-[12px] font-medium text-white/60 transition-colors group-hover:text-white">
                          {t.titulo}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Filtros */}
      <section className="sticky top-[60px] z-30 mt-8 border-y border-white/[0.07] bg-ink-950/85 backdrop-blur-xl md:top-[96px]">
        <div className="container-page py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por título o contenido…"
                className="field !rounded-full !py-2.5 pl-11 pr-10"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-white/35 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as Orden)}
                aria-label="Ordenar por"
                className="select-dark !rounded-full !py-2.5 text-[12px]"
              >
                <option value="fecha">Más recientes</option>
                <option value="popularidad">Popularidad</option>
                <option value="vistas">Más vistas</option>
              </select>

              <div className="flex items-center gap-1 rounded-full border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Vista de cuadrícula"
                  className={[
                    'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                    viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-white/35 hover:text-white',
                  ].join(' ')}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Vista de lista"
                  className={[
                    'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                    viewMode === 'list' ? 'bg-white/10 text-white' : 'text-white/35 hover:text-white',
                  ].join(' ')}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={limpiar}
                className="rounded-full px-3 py-2 text-[12px] font-medium text-white/40 transition-colors hover:text-white"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            {categorias.map((cat) => (
              <Chip
                key={cat}
                active={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className="whitespace-nowrap"
              >
                <CategoriaIcon nombre={cat} />
                {cat}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      {/* Listado */}
      <section className="container-page relative pt-10">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[16/10] w-full" />
                <Skeleton className="h-4 w-4/5" rounded="rounded-full" />
                <Skeleton className="h-3 w-3/5" rounded="rounded-full" />
              </div>
            ))}
          </div>
        ) : currentNews.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="Sin resultados"
            description="No encontramos artículos con esos filtros. Prueba con otra búsqueda o categoría."
            action={
              <button type="button" onClick={limpiar} className="btn btn-outline btn-md mt-2">
                Limpiar filtros
              </button>
            }
          />
        ) : viewMode === 'grid' ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {currentNews.map((noticia) => (
              <article
                key={noticia.id}
                onClick={() => openNews(noticia)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') openNews(noticia);
                }}
                role="link"
                tabIndex={0}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-900/60 transition-all duration-500 ease-smooth hover:-translate-y-1 hover:border-white/20 hover:bg-ink-900 hover:shadow-lift"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={mediaUrl(noticia.imagen)}
                    alt={noticia.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/20 to-transparent" />

                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-ink-950/70 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-label text-white/85 backdrop-blur">
                      <CategoriaIcon nombre={noticia.categoria} className="h-2.5 w-2.5" />
                      {noticia.categoria}
                    </span>
                    {noticia.destacada ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-gold-300/30 bg-gold-500/20 px-2 py-1 text-[9px] font-bold uppercase tracking-label text-gold-200 backdrop-blur">
                        <Star className="h-2.5 w-2.5" /> Destacado
                      </span>
                    ) : null}
                  </div>

                  {noticia.es_internacional ? (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-ink-950/70 px-2 py-1 text-[9px] font-bold uppercase tracking-label text-white/80 backdrop-blur">
                      <Globe className="h-2.5 w-2.5" /> Global
                    </span>
                  ) : null}

                  <div className="absolute inset-x-4 bottom-3 flex items-center gap-3 text-[10px] text-white/50">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" /> {formatFecha(noticia.fecha)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {noticia.vistas.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="line-clamp-3 font-display text-[18px] font-semibold leading-snug text-white transition-colors duration-300 group-hover:text-brand-200">
                    {noticia.titulo}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 flex-1 text-[13px] leading-relaxed text-white/40">
                    {truncateWords(noticia.resumen || noticia.contenido, 32)}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
                    <div className="flex min-w-0 items-center gap-2">
                      {noticia.autor_info?.avatar ? (
                        <img
                          src={mediaUrl(noticia.autor_info.avatar)}
                          alt={noticia.autor_info?.nombre || ''}
                          className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                        />
                      ) : (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-gold-500">
                          <User className="h-3 w-3 text-white" />
                        </span>
                      )}
                      <span className="truncate text-[11px] text-white/50">
                        {noticia.autor_info?.nombre || 'Redacción'}
                      </span>
                    </div>
                    {shareButton(noticia, true)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {currentNews.map((noticia) => (
              <article
                key={noticia.id}
                onClick={() => openNews(noticia)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') openNews(noticia);
                }}
                role="link"
                tabIndex={0}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-900/60 transition-all duration-500 hover:border-white/20 hover:bg-ink-900 sm:flex-row"
              >
                <div className="relative h-52 shrink-0 overflow-hidden sm:h-auto sm:w-72">
                  <img
                    src={mediaUrl(noticia.imagen)}
                    alt={noticia.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent sm:bg-gradient-to-r" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-ink-950/70 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-label text-white/85 backdrop-blur">
                    <CategoriaIcon nombre={noticia.categoria} className="h-2.5 w-2.5" />
                    {noticia.categoria}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="mb-2 flex flex-wrap items-center gap-3 text-[10px] text-white/35">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" /> {formatFecha(noticia.fecha)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {noticia.vistas.toLocaleString()}
                    </span>
                    {noticia.es_internacional ? (
                      <span className="inline-flex items-center gap-1 text-gold-300/80">
                        <Globe className="h-3 w-3" /> Internacional
                      </span>
                    ) : null}
                  </div>

                  <h2 className="line-clamp-2 font-display text-xl font-semibold leading-snug text-white transition-colors group-hover:text-brand-200 sm:text-2xl">
                    {noticia.titulo}
                  </h2>
                  <p className="mt-2 line-clamp-2 flex-1 text-[13px] leading-relaxed text-white/40">
                    {truncateWords(noticia.resumen || noticia.contenido, 40)}
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {noticia.autor_info?.avatar ? (
                        <img
                          src={mediaUrl(noticia.autor_info.avatar)}
                          alt={noticia.autor_info?.nombre || ''}
                          className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                        />
                      ) : (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-gold-500">
                          <User className="h-3 w-3 text-white" />
                        </span>
                      )}
                      <span className="truncate text-[11px] text-white/50">
                        {noticia.autor_info?.nombre || 'Redacción'}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {shareButton(noticia)}
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/40 transition-all group-hover:border-brand-400/50 group-hover:text-brand-200">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Paginación */}
        {!loading && totalPages > 1 ? (
          <nav className="mt-14 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="flex h-10 items-center gap-1.5 rounded-full border border-white/10 px-4 text-[12px] text-white/55 transition-colors hover:border-white/25 hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Anterior</span>
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  aria-current={currentPage === page ? 'page' : undefined}
                  className={[
                    'h-9 w-9 rounded-full text-[12px] font-semibold transition-colors',
                    currentPage === page
                      ? 'bg-brand-500 text-white shadow-glow'
                      : 'text-white/45 hover:bg-white/[0.06] hover:text-white',
                  ].join(' ')}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="flex h-10 items-center gap-1.5 rounded-full border border-white/10 px-4 text-[12px] text-white/55 transition-colors hover:border-white/25 hover:text-white disabled:opacity-30"
            >
              <span className="hidden sm:inline">Siguiente</span> <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        ) : null}
      </section>

      {showScrollTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver arriba"
          className="fixed bottom-28 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-ink-900/90 text-white/60 shadow-card backdrop-blur-xl transition-colors hover:text-white sm:bottom-32 sm:right-8"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
