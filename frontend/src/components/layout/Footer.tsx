import { Link } from 'react-router-dom';
import { ArrowUpRight, Headphones, Play } from 'lucide-react';
import { PLAY_EVENT, SOCIAL_LINKS } from '../../lib/socials';
import LiveDot from '../ui/LiveDot';

const EXPLORAR = [
  { label: 'Inicio', to: '/' },
  { label: 'Noticias', to: '/noticias' },
  { label: 'Notas', to: '/notas' },
  { label: 'Fans Choice', to: '/fans-choice-resultados' },
  { label: 'Salón de la Fama', to: '/salon-de-la-fama' },
  { label: 'Redes sociales', to: '/#redes' },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-white/[0.07] bg-ink-950 pb-[76px]">
      <div className="absolute inset-x-0 top-0 h-px bg-brand-line" />
      <div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 glow-brand opacity-40 blur-2xl" />

      <div className="container-page relative">
        <div className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          {/* Marca */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="Radio Conexión Latam"
                className="h-12 w-12 rounded-2xl object-cover ring-1 ring-white/15"
              />
              <div className="leading-none">
                <p className="font-display text-lg font-semibold tracking-tight text-white">Radio Conexión</p>
                <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.34em] text-brand-300/90">Latam</p>
              </div>
            </div>

            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/45">
              Noticias, música y cultura pop de Latinoamérica. Una señal hecha por y para la comunidad, las 24 horas.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent(PLAY_EVENT))}
                className="btn btn-outline btn-md"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Escuchar ahora
              </button>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/45">
                <LiveDot size="sm" /> Señal 24/7
              </span>
            </div>
          </div>

          {/* Explorar */}
          <div>
            <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-label text-white/30">Explorar</h3>
            <ul className="space-y-3">
              {EXPLORAR.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-1.5 text-sm text-white/55 transition-colors hover:text-white"
                  >
                    {item.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-60" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Redes */}
          <div>
            <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-label text-white/30">Síguenos</h3>
            <ul className="space-y-3">
              {SOCIAL_LINKS.map(({ name, url, Icon }) => (
                <li key={name}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2.5 text-sm text-white/55 transition-colors hover:text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-white/30 transition-colors group-hover:text-brand-300" />
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Emisora */}
          <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
            <div className="flex items-center gap-2 text-white/40">
              <Headphones className="h-4 w-4" />
              <span className="text-[10px] font-semibold uppercase tracking-label">En el aire</span>
            </div>
            <p className="mt-4 font-display text-xl leading-snug text-white">
              Conexión Musical
              <span className="block text-base text-white/40">Programación continua</span>
            </p>
            <p className="mt-3 text-xs leading-relaxed text-white/35">
              Transmisión independiente desde Latinoamérica para el mundo.
            </p>
          </div>
        </div>

        {/* Pie legal */}
        <div className="flex flex-col gap-4 border-t border-white/[0.07] py-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/30">
            © {new Date().getFullYear()} Radio Conexión Latam. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-label text-white/25">WebMasters Radio</span>
            <span className="h-3 w-px bg-white/10" />
            <img
              src="/logovarnox.png"
              alt="Varnox Tech"
              className="h-4 w-auto opacity-50 transition-opacity hover:opacity-80"
              loading="lazy"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
