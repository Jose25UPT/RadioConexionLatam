import { ArrowRight, Play, Radio as RadioIcon, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { requestPlay } from '../../lib/socials';
import Equalizer from '../ui/Equalizer';
import LiveDot from '../ui/LiveDot';

const STATS = [
  { value: '24/7', label: 'Señal continua' },
  { value: 'LATAM', label: 'Cobertura regional' },
  { value: 'Diario', label: 'Nuevas historias' },
];

export default function Hero() {
  const handlePlay = () => {
    requestPlay();
  };

  return (
    <section id="inicio" className="relative isolate overflow-hidden">
      {/* Fondo cinematográfico */}
      <div className="absolute inset-0 -z-10">
        <img
          src="/portada1.png"
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-105 object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink-950/80 via-ink-950/90 to-ink-950" />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_15%_20%,rgba(236,45,92,0.22),transparent_60%),radial-gradient(60%_50%_at_85%_10%,rgba(223,169,75,0.14),transparent_60%)]" />
        <div className="grain absolute inset-0" />
      </div>

      <div className="container-page relative">
        <div className="grid items-center gap-14 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-24">
          {/* Texto */}
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-3 pr-4 backdrop-blur">
              <LiveDot size="sm" />
              <span className="text-[10px] font-semibold uppercase tracking-label text-white/65">En vivo</span>
              <span className="h-3 w-px bg-white/15" />
              <span className="text-[10px] font-medium uppercase tracking-label text-white/35">Desde Latinoamérica</span>
            </div>

            <h1 className="mt-7 font-display text-[2.6rem] font-semibold leading-[1.03] tracking-tight text-white text-shadow-hero sm:text-6xl lg:text-[4.15rem]">
              Siempre conectados
              <br />
              con <span className="text-gradient-brand italic">la cultura que nos une.</span>
            </h1>

            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/55 sm:text-base">
              Noticias, música y conversación sin filtros. Una señal independiente que acompaña a
              Latinoamérica las 24 horas del día.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" onClick={handlePlay} className="btn btn-primary btn-lg group">
                <Play className="h-4 w-4 fill-current transition-transform duration-300 group-hover:scale-110" />
                Escuchar en vivo
              </button>
              <Link to="/noticias" className="btn btn-outline btn-lg group">
                Explorar noticias
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-6">
              {STATS.map((stat) => (
                <div key={stat.label} className="px-4 first:pl-0">
                  <dt className="font-display text-xl font-semibold text-white sm:text-2xl">{stat.value}</dt>
                  <dd className="mt-1 text-[10px] font-medium uppercase tracking-label text-white/35">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Tarjeta "al aire" */}
          <div className="relative mx-auto w-full max-w-[400px] animate-fade-up [animation-delay:120ms]">
            <div className="absolute -inset-6 -z-10 rounded-[40px] glow-brand opacity-60 blur-2xl" />

            <div className="rounded-[30px] border border-white/10 bg-white/[0.045] p-4 shadow-lift backdrop-blur-xl">
              <div className="flex items-center justify-between px-1 pb-3">
                <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-label text-white/45">
                  <RadioIcon className="h-3.5 w-3.5 text-brand-300" /> Al aire
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-label text-brand-200">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-400" /> Live
                </span>
              </div>

              <div className="relative overflow-hidden rounded-[22px]">
                <img
                  src="/logo.jpg"
                  alt="Portada de Radio Conexión Latam"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-label text-white/50">Radio Conexión Latam</p>
                  <p className="mt-1 font-display text-2xl font-semibold leading-tight text-white">
                    Conexión Musical
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-1 pt-4">
                <div>
                  <p className="text-[11px] font-medium text-white/70">Programación continua</p>
                  <p className="text-[11px] text-white/35">Siempre conectados</p>
                </div>
                <button
                  type="button"
                  onClick={handlePlay}
                  aria-label="Reproducir señal en vivo"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink-950 shadow-lg transition-transform duration-300 hover:scale-105"
                >
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/[0.07] bg-ink-950/60 px-4 py-3">
                <Equalizer bars={14} className="h-5 opacity-80" />
                <span className="text-[10px] font-semibold uppercase tracking-label text-white/30">
                  Audio HD
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Cinta inferior */}
        <div className="flex items-center justify-between border-t border-white/[0.07] py-5">
          <Link
            to="/fans-choice-resultados"
            className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-label text-white/40 transition-colors hover:text-gold-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            LATAM Awards · Fans Choice 2026
            <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          <span className="hidden text-[10px] uppercase tracking-label text-white/20 sm:block">
            Desliza para descubrir
          </span>
        </div>
      </div>
    </section>
  );
}
