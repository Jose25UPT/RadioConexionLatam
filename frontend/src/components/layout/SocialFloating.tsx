import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SOCIAL_LINKS } from '../../lib/socials';

/** Riel flotante de redes sociales (solo si cabe fuera del contenido). */
export default function SocialFloating() {
  const [open, setOpen] = useState(true);

  return (
    <div className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 min-[1340px]:block">
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Ocultar redes' : 'Mostrar redes'}
          className={[
            'mt-1 flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-ink-900/90 text-white/60 shadow-card backdrop-blur-xl transition-all duration-300 hover:text-white',
            open ? 'opacity-100' : 'opacity-70',
          ].join(' ')}
        >
          {open ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>

        <ul
          className={[
            'flex flex-col gap-1.5 overflow-hidden rounded-2xl border border-white/10 bg-ink-900/80 p-1.5 shadow-card backdrop-blur-xl transition-all duration-500 ease-smooth',
            open ? 'max-h-[400px] translate-x-0 opacity-100' : 'pointer-events-none max-h-0 -translate-x-2 py-0 opacity-0',
          ].join(' ')}
        >
          {SOCIAL_LINKS.map(({ name, url, Icon, color }) => (
            <li key={name} className="group relative">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={name}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white/60 transition-all duration-300 hover:bg-white/[0.07] hover:text-white"
                style={{ ['--brand' as string]: color }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = color;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '';
                }}
              >
                <Icon className="h-3.5 w-3.5" />
              </a>
              <span className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-ink-950/95 px-2 py-1 text-[11px] font-semibold uppercase tracking-label text-white/70 opacity-0 shadow-lg backdrop-blur transition-opacity duration-200 group-hover:opacity-100">
                {name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
