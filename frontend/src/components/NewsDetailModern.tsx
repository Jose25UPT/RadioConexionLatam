import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Facebook,
  Globe,
  Link2,
  MessageCircle,
  Share2,
  Star,
  TrendingUp,
  User,
} from 'lucide-react';

import type { Noticia as NoticiaTipo } from '../types/Noticia';
import { fetchJson } from '../lib/api';
import { formatFecha, mediaUrl, slugify } from '../lib/format';
import { truncateWords } from '../lib/text';
import Skeleton from './ui/Skeleton';

// Dominios permitidos para iframes embebidos
const ALLOWED_EMBED_ORIGINS = new Set([
  'https://www.youtube.com',
  'https://www.youtube-nocookie.com',
  'https://player.vimeo.com',
  'https://open.spotify.com',
  'https://w.soundcloud.com',
]);

function isSafeEmbedUrl(url: string): boolean {
  try {
    return ALLOWED_EMBED_ORIGINS.has(new URL(url).origin);
  } catch {
    return false;
  }
}

function resolveOembedToIframe(html: string): string {
  return html.replace(
    /<figure[^>]*class="[^"]*media[^"]*"[^>]*>\s*<oembed\s+url="([^"]+)"\s*><\/oembed>\s*<\/figure>/gi,
    (_match, url: string) => {
      const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
      if (ytMatch) {
        const embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}`;
        return `<div class="video-embed" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;margin:1.5rem 0"><iframe src="${embedUrl}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allowfullscreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>`;
      }
      const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
      if (vimeoMatch) {
        const embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
        return `<div class="video-embed" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;margin:1.5rem 0"><iframe src="${embedUrl}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allowfullscreen></iframe></div>`;
      }
      // URL no reconocida: eliminar el bloque para evitar iframes arbitrarios
      return '';
    },
  );
}

// Hook de DOMPurify: restringe src de iframes a dominios conocidos
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'IFRAME') {
    const src = node.getAttribute('src') || '';
    if (!isSafeEmbedUrl(src)) {
      node.removeAttribute('src');
    }
  }
});

// ── Carrusel de artículos relacionados ─────────────────────────────────────
function RelacionadasCarrusel({
  noticias,
  navigate,
}: {
  noticias: NoticiaTipo[];
  navigate: ReturnType<typeof useNavigate>;
}) {
  const [slide, setSlide] = useState(0);
  const [cardW, setCardW] = useState(0);
  const [perView, setPerView] = useState(3);
  const trackRef = useRef<HTMLDivElement>(null);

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
  const prev = () => setSlide((s) => (s <= 0 ? maxSlide : s - 1));
  const next = () => setSlide((s) => (s >= maxSlide ? 0 : s + 1));

  if (noticias.length === 0) {
    return <p className="py-8 text-center text-sm text-stone-400">No hay artículos relacionados disponibles.</p>;
  }

  return (
    <div>
      <div className="overflow-hidden">
        <div
          ref={trackRef}
          className="flex transition-transform duration-700 ease-smooth"
          style={{ transform: `translateX(-${slide * cardW}px)` }}
        >
          {noticias.map((rel) => (
            <div key={rel.id} className="w-full flex-none px-2.5 sm:w-1/2 lg:w-1/3">
              <article
                onClick={() => navigate(`/noticia/${rel.slug || slugify(rel.titulo)}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/noticia/${rel.slug || slugify(rel.titulo)}`);
                }}
                role="link"
                tabIndex={0}
                className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white transition-all duration-500 ease-smooth hover:-translate-y-1 hover:border-amber-200 hover:shadow-[0_28px_60px_-32px_rgba(146,64,14,0.28)]"
              >
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={mediaUrl(rel.imagen)}
                    alt={rel.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
                  {rel.categoria ? (
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-label text-stone-700 backdrop-blur">
                      {rel.categoria}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="line-clamp-2 font-display text-[16px] font-semibold leading-snug text-stone-900 transition-colors group-hover:text-fuchsia-700">
                    {rel.titulo}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-[12px] leading-relaxed text-stone-500">
                    {truncateWords(rel.resumen, 24)}
                  </p>
                  <div className="mt-4 flex items-center gap-3 border-t border-stone-100 pt-3 text-[10px] text-stone-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" /> {formatFecha(rel.fecha)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {(rel.vistas ?? 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>

      {noticias.length > perView ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={prev}
            aria-label="Anterior"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 transition-colors hover:border-amber-300 hover:text-amber-700"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex gap-1.5">
            {Array.from({ length: maxSlide + 1 }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSlide(i)}
                aria-label={`Grupo ${i + 1}`}
                className={[
                  'rounded-full transition-all duration-300',
                  i === slide ? 'h-1.5 w-6 bg-fuchsia-500' : 'h-1.5 w-1.5 bg-stone-300 hover:bg-stone-400',
                ].join(' ')}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={next}
            aria-label="Siguiente"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 transition-colors hover:border-amber-300 hover:text-amber-700"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

// ── Componente principal ────────────────────────────────────────────────────
export default function NewsDetailModern() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [noticia, setNoticia] = useState<NoticiaTipo | null>(null);
  const [relacionadas, setRelacionadas] = useState<NoticiaTipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } catch {
      /* no-op */
    }
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        if (!slug) throw new Error('Slug inválido');
        let detalle: NoticiaTipo | null = null;
        try {
          detalle = await fetchJson<NoticiaTipo>(`/api/noticias/slug/${encodeURIComponent(slug)}`);
        } catch {
          try {
            const lista = await fetchJson<NoticiaTipo[]>('/api/noticias/?limite=200');
            const match = (lista || []).find(
              (n) => (n.slug && n.slug === slug) || slugify(n.titulo) === slug,
            );
            if (match) {
              detalle = match;
              const canonical = match.slug || slugify(match.titulo);
              if (canonical && canonical !== slug) navigate(`/noticia/${canonical}` as any, { replace: true });
            }
          } catch {
            /* no-op */
          }
        }
        if (!mounted) return;
        if (!detalle) throw new Error('Artículo no encontrado');
        setNoticia(detalle);
        const cat = detalle?.categoria;
        if (cat) {
          const rel = await fetchJson<NoticiaTipo[]>(
            `/api/noticias/?categoria=${encodeURIComponent(cat)}&limite=10`,
          );
          if (mounted) {
            setRelacionadas(
              (rel || [])
                .filter((n) => n.slug !== detalle!.slug && String(n.id) !== String(detalle!.id))
                .slice(0, 9),
            );
          }
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Error cargando noticia';
        if (mounted) setError(msg);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [slug]);

  // Registrar vista
  useEffect(() => {
    if (!noticia?.id) return;
    fetch(`/api/noticias/${noticia.id}/vista`, { method: 'POST' }).catch(() => {});
  }, [noticia?.id]);

  // Progreso de lectura
  useEffect(() => {
    const onScroll = () => {
      const el = bodyRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const done = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      setProgress(total > 0 ? (done / total) * 100 : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [noticia?.id]);

  // Artículos del mismo autor
  const [articulosAutor, setArticulosAutor] = useState<{ id: number; titulo: string; slug?: string }[]>([]);
  const [mostrarArticulos, setMostrarArticulos] = useState(false);
  const [cargandoArticulos, setCargandoArticulos] = useState(false);

  const toggleArticulosAutor = async () => {
    if (mostrarArticulos) {
      setMostrarArticulos(false);
      return;
    }
    if (articulosAutor.length > 0) {
      setMostrarArticulos(true);
      return;
    }
    const autorId = noticia?.autor_id;
    if (!autorId) return;
    setCargandoArticulos(true);
    try {
      const data = await fetchJson<{ id: number; titulo: string; slug?: string }[]>(
        `/api/noticias/?autor_id=${autorId}&limite=20`,
      );
      setArticulosAutor(
        (data || []).filter((a) => a.slug !== noticia?.slug && String(a.id) !== String(noticia?.id)),
      );
      setMostrarArticulos(true);
    } catch {
      /* no-op */
    } finally {
      setCargandoArticulos(false);
    }
  };

  const handleShare = async () => {
    const currentUrl = window.location.href;
    const shareTitle = noticia?.titulo || 'Compartir noticia';
    const text = noticia?.resumen || 'Mira esta noticia';
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text, url: currentUrl });
        return;
      }
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        await navigator.clipboard.writeText(currentUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        /* no-op */
      }
    }
  };

  const redesOrden = ['twitter', 'x', 'facebook', 'instagram', 'linkedin', 'youtube', 'twitch', 'web', 'site', 'pagina'];
  const ordenarRedes = (obj: Record<string, string>) => {
    const entries = Object.entries(obj).filter(([, v]) => !!v);
    entries.sort((a, b) => redesOrden.indexOf(a[0].toLowerCase()) - redesOrden.indexOf(b[0].toLowerCase()));
    return entries;
  };
  const normalizeUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

  // SEO / OG
  const siteName = 'Radio Conexión Latam';
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const img = noticia?.imagen ? mediaUrl(noticia.imagen) : '/logo.jpg';
  const title = noticia?.titulo || '';
  const description =
    noticia?.resumen || (noticia?.contenido ?? '').replace(/<[^>]+>/g, '').slice(0, 160) || '';
  const publishedTime = noticia?.fecha ? new Date(noticia.fecha).toISOString() : new Date().toISOString();
  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: title || 'Noticia',
      image: [img],
      datePublished: publishedTime,
      author: noticia?.autor_info?.nombre ? { '@type': 'Person', name: noticia.autor_info.nombre } : undefined,
      publisher: {
        '@type': 'Organization',
        name: siteName,
        logo: { '@type': 'ImageObject', url: '/logo.jpg' },
      },
      description,
      mainEntityOfPage: url,
    }),
    [title, img, publishedTime, url, description, noticia?.autor_info?.nombre],
  );

  const autorAvatar = mediaUrl(noticia?.autor_info?.avatar, '/logo.jpg');
  const shareUrl = encodeURIComponent(url);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50/70 to-white">
        <div className="container-page py-14">
          <Skeleton tone="light" className="h-8 w-40" rounded="rounded-full" />
          <Skeleton tone="light" className="mt-6 h-[380px] w-full" rounded="rounded-3xl" />
          <div className="mx-auto mt-10 max-w-3xl space-y-4">
            <Skeleton tone="light" className="h-5 w-4/5" rounded="rounded-full" />
            <Skeleton tone="light" className="h-4 w-full" rounded="rounded-full" />
            <Skeleton tone="light" className="h-4 w-11/12" rounded="rounded-full" />
            <Skeleton tone="light" className="h-4 w-3/5" rounded="rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !noticia) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-gradient-to-b from-amber-50/70 to-white px-5 text-center">
        <p className="font-display text-7xl text-gradient-brand">404</p>
        <h2 className="mt-3 font-display text-2xl text-stone-900">Artículo no encontrado</h2>
        <p className="mt-3 max-w-sm text-sm text-stone-500">
          {error || 'Lo sentimos, no pudimos encontrar el artículo que buscas.'}
        </p>
        <button type="button" onClick={() => navigate('/noticias')} className="btn btn-primary btn-md mt-7">
          Ver todas las noticias
        </button>
      </div>
    );
  }

  return (
    <div className="relative bg-white">
      <Helmet>
        <title>{`${title} | ${siteName}`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={`${title} | ${siteName}`} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={img} />
        <meta property="og:url" content={url} />
        <meta property="og:site_name" content={siteName} />
        <meta property="og:locale" content="es_LA" />
        <meta property="article:published_time" content={publishedTime} />
        {noticia.categoria ? <meta property="article:section" content={noticia.categoria} /> : null}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${title} | ${siteName}`} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={img} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      {/* Progreso de lectura */}
      <div className="fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-brand-500 via-brand-400 to-gold-300 transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Hero */}
      <section className="relative flex min-h-[68vh] items-end overflow-hidden pb-12 pt-32">
        <div className="absolute inset-0 -z-10">
          <img
            src={mediaUrl(noticia.imagen)}
            alt={noticia.titulo}
            className="h-full w-full scale-105 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/85 to-ink-950/45" />
          <div className="grain absolute inset-0" />
        </div>

        <div className="container-page relative">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[12px] font-medium text-white/75 backdrop-blur transition-colors hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {noticia.categoria ? (
              <span className="rounded-full border border-brand-400/40 bg-brand-500/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-label text-brand-200">
                {noticia.categoria}
              </span>
            ) : null}
            {noticia.destacada ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-300/30 bg-gold-500/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-label text-gold-200">
                <Star className="h-3 w-3" /> Destacado
              </span>
            ) : null}
            {(noticia.likes + noticia.comentarios + noticia.compartidos) > 20 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-label text-white/60 backdrop-blur">
                <TrendingUp className="h-3 w-3" /> En tendencia
              </span>
            ) : null}
          </div>

          <h1 className="mt-5 max-w-4xl font-display text-[2.1rem] font-semibold leading-[1.08] tracking-tight text-white text-shadow-hero sm:text-5xl lg:text-[3.5rem]">
            {noticia.titulo}
          </h1>

          {noticia.resumen ? (
            <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-white/60 sm:text-lg">
              {truncateWords(noticia.resumen, 50)}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[12px] text-white/50">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-white/35" /> {formatFecha(noticia.fecha)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4 text-white/35" /> {(noticia.vistas ?? 0).toLocaleString()} vistas
            </span>
            {noticia.tiempo_lectura ? (
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-white/35" /> {noticia.tiempo_lectura} min de lectura
              </span>
            ) : null}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-gradient-to-br from-brand-500 to-gold-500 p-[1.5px]">
                <img
                  src={autorAvatar}
                  alt={noticia.autor_info?.nombre || 'Autor'}
                  className="h-11 w-11 rounded-full border-2 border-ink-950 object-cover"
                />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-white">
                  {noticia.autor_info?.nombre || 'Redacción'}
                </p>
                <p className="text-[11px] text-white/40">
                  {noticia.autor_info?.titulo || noticia.programa || 'Radio Conexión Latam'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="btn btn-outline btn-md"
            >
              {copied ? <Check className="h-4 w-4 text-gold-300" /> : <Share2 className="h-4 w-4" />}
              {copied ? 'Enlace copiado' : 'Compartir'}
            </button>
          </div>
        </div>
      </section>

      {/* Riel de compartir */}
      <div className="fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 xl:flex">
        <span className="text-[9px] font-semibold uppercase tracking-label text-stone-400 [writing-mode:vertical-rl]">
          Compartir
        </span>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Compartir en Facebook"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400 transition-colors hover:border-fuchsia-300 hover:text-fuchsia-600"
        >
          <Facebook className="h-3.5 w-3.5" />
        </a>
        <a
          href={`https://wa.me/?text=${shareUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Compartir en WhatsApp"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400 transition-colors hover:border-emerald-300 hover:text-emerald-600"
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Copiar enlace"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-400 transition-colors hover:border-amber-300 hover:text-amber-700"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-amber-600" /> : <Link2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Cuerpo */}
      <section className="relative bg-white py-16" ref={bodyRef}>
        <div className="pointer-events-none absolute -left-40 top-40 h-80 w-80 rounded-full bg-fuchsia-200/30 blur-3xl" />
        <div className="container-page relative">
          <article className="mx-auto max-w-[760px]">
            <div
              className="prose-noticia-light"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(resolveOembedToIframe(noticia.contenido || ''), {
                  ADD_TAGS: ['iframe'],
                  ADD_ATTR: ['allowfullscreen', 'allow', 'frameborder', 'scrolling', 'src'],
                  FORCE_BODY: true,
                }),
              }}
            />

            {noticia.destacado ? (
              <blockquote className="my-12 rounded-2xl border-l-2 border-amber-400 bg-gradient-to-r from-amber-50 to-transparent p-7">
                <p className="font-display text-xl italic leading-relaxed text-stone-800 sm:text-2xl">
                  “{noticia.destacado}”
                </p>
                <cite className="mt-4 block text-[11px] font-semibold uppercase not-italic tracking-label text-amber-700">
                  — Del artículo
                </cite>
              </blockquote>
            ) : null}
          </article>
        </div>
      </section>

      {/* Autor */}
      {noticia.autor_info ? (
        <section className="border-y border-amber-100 bg-amber-50/40 py-16">
          <div className="container-page">
            <div className="mx-auto max-w-[760px] overflow-hidden rounded-3xl border border-amber-100 bg-white shadow-sm">
              <div className="relative h-20 bg-gradient-to-r from-purple-700 via-fuchsia-600 to-amber-500">
                <div className="grain absolute inset-0" />
              </div>

              <div className="px-6 pb-7 sm:px-8">
                <div className="-mt-10 mb-5 flex flex-col gap-4 sm:flex-row sm:items-end">
                  <div className="rounded-2xl bg-white p-1 ring-1 ring-amber-100">
                    <img
                      src={autorAvatar}
                      alt={noticia.autor_info.nombre || 'Autor'}
                      className="h-20 w-20 rounded-xl object-cover sm:h-24 sm:w-24"
                    />
                  </div>

                  <div className="flex-1 pb-1 text-center sm:text-left">
                    <p className="text-[10px] font-semibold uppercase tracking-label text-stone-400">Sobre el autor</p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-stone-900">
                      {noticia.autor_info.nombre || 'Redacción'}
                    </h3>
                    {noticia.autor_info.titulo ? (
                      <p className="text-[12px] font-medium text-fuchsia-600">{noticia.autor_info.titulo}</p>
                    ) : null}
                    {noticia.programa ? (
                      <p className="mt-0.5 text-[11px] text-stone-400">Programa: {noticia.programa}</p>
                    ) : null}
                  </div>

                  {(noticia.autor_info.articulos_total ?? 0) > 0 ? (
                    <div className="shrink-0 rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-2 text-center">
                      <p className="font-display text-2xl font-semibold text-amber-600">
                        {noticia.autor_info.articulos_total}
                      </p>
                      <p className="text-[9px] font-semibold uppercase tracking-label text-stone-500">Artículos</p>
                    </div>
                  ) : null}
                </div>

                {noticia.autor_info.descripcion ? (
                  <p className="text-sm leading-relaxed text-stone-600">{noticia.autor_info.descripcion}</p>
                ) : null}

                {noticia.autor_info.redes_sociales &&
                Object.keys(noticia.autor_info.redes_sociales).length > 0 ? (
                  <div className="mt-6">
                    <p className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-label text-stone-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-500" /> Presencia digital
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ordenarRedes(noticia.autor_info.redes_sociales).map(([platform, platformUrl]) => (
                        <a
                          key={platform}
                          href={normalizeUrl(platformUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-medium capitalize text-stone-600 transition-colors hover:border-fuchsia-300 hover:text-fuchsia-700"
                        >
                          {platform.toLowerCase() === 'web' ? (
                            <Globe className="h-3 w-3" />
                          ) : (
                            <span className="text-[10px] font-bold">{platform.charAt(0).toUpperCase()}</span>
                          )}
                          {platform}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={toggleArticulosAutor}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-[11px] font-semibold text-stone-700 transition-colors hover:border-amber-300 hover:text-amber-800"
                  >
                    <User className="h-3.5 w-3.5" />
                    {cargandoArticulos
                      ? 'Cargando…'
                      : `Más artículos de ${(noticia.autor_info.nombre || 'este autor').split(' ')[0]}`}
                    <ChevronDown
                      className={['h-3.5 w-3.5 transition-transform', mostrarArticulos ? 'rotate-180' : ''].join(' ')}
                    />
                  </button>

                  {mostrarArticulos ? (
                    <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200">
                      {articulosAutor.length === 0 ? (
                        <p className="p-4 text-sm text-stone-500">No hay más artículos de este autor.</p>
                      ) : (
                        <ul className="divide-y divide-stone-100">
                          {articulosAutor.map((a) => (
                            <li key={a.id}>
                              <a
                                href={`/noticia/${a.slug ?? a.id}`}
                                className="group flex items-center justify-between gap-3 px-4 py-3 text-[13px] text-stone-600 transition-colors hover:bg-amber-50 hover:text-amber-800"
                              >
                                <span className="line-clamp-1">{a.titulo}</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-stone-300 transition-colors group-hover:text-fuchsia-500" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Relacionadas */}
      <section className="bg-white py-20">
        <div className="container-page">
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <span className="h-px w-8 bg-gradient-to-r from-fuchsia-500/70 to-transparent" />
                <span className="text-[11px] font-semibold uppercase tracking-label text-amber-700">Sigue leyendo</span>
              </div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
                Artículos relacionados
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/noticias')}
              className="hidden shrink-0 items-center gap-1.5 text-[12px] font-semibold text-stone-500 transition-colors hover:text-stone-900 sm:inline-flex"
            >
              Ver todas <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <RelacionadasCarrusel noticias={relacionadas} navigate={navigate} />
        </div>
      </section>
    </div>
  );
}
