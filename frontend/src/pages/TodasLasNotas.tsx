import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, MessageSquareQuote, Quote, User } from 'lucide-react';
import DOMPurify from 'dompurify';
import { fetchJson } from '../lib/api';
import { mediaUrl, timeAgo } from '../lib/format';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';

interface Nota {
  id: number;
  contenido: string;
  autor_nombre: string | null;
  autor_avatar: string | null;
  created_at: string;
}

const PER_PAGE = 12;

function purifyNota(html: string): string {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'u', 'em', 'strong', 'br', 'p', 'span', 'div'],
    ALLOWED_ATTR: ['style'],
    FORCE_BODY: true,
  });
  return clean.replace(/style="([^"]*)"/g, (_, v) => {
    const m = String(v).match(/text-align\s*:\s*(left|center|right|justify)/i);
    return m ? `style="text-align:${m[1]}"` : '';
  });
}

export default function TodasLasNotas() {
  const navigate = useNavigate();
  const [notas, setNotas] = useState<Nota[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchJson<Nota[]>(`/api/notas/?limite=${PER_PAGE}&offset=${page * PER_PAGE}`),
      fetchJson<{ total: number }>('/api/notas/total'),
    ])
      .then(([data, t]) => {
        setNotas(Array.isArray(data) ? data : []);
        setTotal(t?.total ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="relative pb-24 pt-10 sm:pt-14">
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 glow-brand opacity-25 blur-3xl" />

      <div className="container-page relative">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-8 inline-flex items-center gap-1.5 text-[12px] font-medium text-white/40 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Regresar
        </button>

        <header className="flex flex-col gap-5 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-brand-300">
                <MessageSquareQuote className="h-4 w-4" />
              </span>
              <span className="eyebrow text-brand-200/80">Redacción</span>
            </div>
            <h1 className="title-display text-4xl sm:text-5xl">
              Notas <span className="text-gradient-brand italic">de la casa</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">
              Apuntes breves, opiniones y novedades de nuestro equipo editorial.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 text-center">
              <p className="font-display text-2xl font-semibold text-white">{total}</p>
              <p className="text-[10px] font-semibold uppercase tracking-label text-white/30">Notas</p>
            </div>
          </div>
        </header>

        <div className="mt-10">
          {loading ? (
            <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="mb-5 break-inside-avoid rounded-3xl border border-white/[0.06] p-5">
                  <Skeleton className="mb-4 h-8 w-8" rounded="rounded-full" />
                  <Skeleton className="mb-2 h-3 w-full" rounded="rounded-full" />
                  <Skeleton className="mb-2 h-3 w-11/12" rounded="rounded-full" />
                  <Skeleton className="mb-5 h-3 w-3/5" rounded="rounded-full" />
                  <Skeleton className="h-6 w-28" rounded="rounded-full" />
                </div>
              ))}
            </div>
          ) : notas.length === 0 ? (
            <EmptyState
              icon={<MessageSquareQuote className="h-6 w-6" />}
              title="Sin notas por ahora"
              description="Nuestro equipo está preparando las próximas notas. Vuelve pronto."
            />
          ) : (
            <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
              {notas.map((n) => (
                <article
                  key={n.id}
                  className="mb-5 break-inside-avoid rounded-3xl border border-white/[0.07] bg-ink-900/60 p-5 transition-all duration-300 hover:border-white/15 hover:bg-ink-900"
                >
                  <Quote className="mb-3 h-5 w-5 text-brand-400/50" />
                  <div
                    className="text-[14px] leading-relaxed text-white/70"
                    dangerouslySetInnerHTML={{ __html: purifyNota(n.contenido) }}
                  />
                  <div className="mt-5 flex items-center gap-2.5 border-t border-white/[0.06] pt-4">
                    {n.autor_avatar ? (
                      <img
                        src={mediaUrl(n.autor_avatar)}
                        alt={n.autor_nombre || ''}
                        className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-gold-500">
                        <User className="h-3 w-3 text-white" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-white/80">
                        {n.autor_nombre || 'Editor'}
                      </p>
                      <p className="text-[10px] text-white/30">{timeAgo(n.created_at)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && !loading ? (
          <nav className="mt-12 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="flex h-10 items-center gap-1.5 rounded-full border border-white/10 px-4 text-[12px] font-medium text-white/60 transition-colors hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </button>
            <span className="text-[12px] tabular-nums text-white/40">
              {page + 1} <span className="text-white/20">/</span> {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="flex h-10 items-center gap-1.5 rounded-full border border-white/10 px-4 text-[12px] font-medium text-white/60 transition-colors hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              Siguiente <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
