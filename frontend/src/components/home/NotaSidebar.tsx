import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageSquareQuote, User } from 'lucide-react';
import DOMPurify from 'dompurify';
import { fetchJson } from '../../lib/api';
import { mediaUrl, timeAgo } from '../../lib/format';
import Skeleton from '../ui/Skeleton';

interface Nota {
  id: number;
  contenido: string;
  autor_nombre: string | null;
  autor_avatar: string | null;
  created_at: string;
}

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

export default function NotaSidebar() {
  const [notas, setNotas] = useState<Nota[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJson<Nota[]>('/api/notas/?limite=5')
      .then((data) => setNotas(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-brand-300">
            <MessageSquareQuote className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-label text-white/70">Notas</p>
            <p className="text-[10px] text-white/30">De nuestra redacción</p>
          </div>
        </div>
        <Link
          to="/notas"
          className="group inline-flex items-center gap-1 text-[11px] font-medium text-white/40 transition-colors hover:text-white"
        >
          Ver todas
          <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-2 rounded-2xl border border-white/[0.06] p-4">
                <Skeleton className="h-3 w-full" rounded="rounded-full" />
                <Skeleton className="h-3 w-4/5" rounded="rounded-full" />
                <Skeleton className="h-3 w-1/3" rounded="rounded-full" />
              </div>
            ))
          : null}

        {!loading && notas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-xs text-white/30">
            Aún no hay notas publicadas.
          </div>
        ) : null}

        {notas.map((n) => (
          <article
            key={n.id}
            className="group rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 transition-all duration-300 hover:border-white/15 hover:bg-white/[0.04]"
          >
            <div
              className="line-clamp-4 text-[12.5px] leading-relaxed text-white/60 transition-colors group-hover:text-white/75"
              dangerouslySetInnerHTML={{ __html: purifyNota(n.contenido) }}
            />
            <div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-3">
              {n.autor_avatar ? (
                <img
                  src={mediaUrl(n.autor_avatar)}
                  alt={n.autor_nombre || ''}
                  className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                />
              ) : (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-gold-500">
                  <User className="h-2.5 w-2.5 text-white" />
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-[10px] text-white/45">
                {n.autor_nombre || 'Editor'}
              </span>
              <span className="shrink-0 text-[10px] text-white/25">{timeAgo(n.created_at)}</span>
            </div>
          </article>
        ))}
      </div>

      {notas.length > 0 ? (
        <Link
          to="/notas"
          className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 py-3 text-[11px] font-semibold uppercase tracking-label text-white/45 transition-colors hover:border-white/25 hover:text-white"
        >
          Todas las notas
          <ArrowRight className="h-3 w-3" />
        </Link>
      ) : null}
    </div>
  );
}
