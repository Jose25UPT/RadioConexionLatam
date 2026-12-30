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
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchJson<Nota[]>('/api/notas/?limite=3')
      .then((data) => setNotas(Array.isArray(data) ? data : []))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
            <MessageSquareQuote className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-label text-stone-700">Notas</p>
            <p className="text-[11px] text-stone-500">De nuestra redacción</p>
          </div>
        </div>
        <Link
          to="/notas"
          className="group inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 transition-colors hover:text-fuchsia-700"
        >
          Ver todas
          <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-2 rounded-2xl border border-stone-100 bg-stone-50/60 p-4">
                <Skeleton tone="light" className="h-3 w-full" rounded="rounded-full" />
                <Skeleton tone="light" className="h-3 w-4/5" rounded="rounded-full" />
                <Skeleton tone="light" className="h-3 w-1/3" rounded="rounded-full" />
              </div>
            ))
          : null}

        {!loading && notas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-200 px-4 py-10 text-center text-xs text-stone-500">
            {error ? 'No pudimos cargar las notas.' : 'Aún no hay notas publicadas.'}
          </div>
        ) : null}

        {notas.map((n) => (
          <article
            key={n.id}
            className="group relative rounded-2xl border border-stone-100 bg-white/70 p-4 transition-all duration-300 hover:border-amber-200 hover:bg-amber-50/50 hover:shadow-[0_14px_30px_-24px_rgba(146,64,14,0.5)]"
          >
            <div
              className="break-anywhere line-clamp-4 text-[12.5px] leading-relaxed text-stone-600 transition-colors group-hover:text-stone-800"
              dangerouslySetInnerHTML={{ __html: purifyNota(n.contenido) }}
            />
            <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3">
              {n.autor_avatar ? (
                <img
                  src={mediaUrl(n.autor_avatar)}
                  alt={n.autor_nombre || ''}
                  className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-stone-200"
                />
              ) : (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-fuchsia-500">
                  <User className="h-2.5 w-2.5 text-white" />
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-[11px] text-stone-500">
                {n.autor_nombre || 'Editor'}
              </span>
              <span className="shrink-0 text-[11px] text-stone-500">{timeAgo(n.created_at)}</span>
            </div>
          </article>
        ))}
      </div>

      {notas.length > 0 ? (
        <Link
          to="/notas"
          className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 py-3 text-[11px] font-semibold uppercase tracking-label text-stone-500 transition-colors hover:border-amber-300 hover:text-amber-800"
        >
          Todas las notas
          <ArrowRight className="h-3 w-3" />
        </Link>
      ) : null}
    </div>
  );
}
