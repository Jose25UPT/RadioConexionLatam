import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Mail, Radio as RadioIcon } from 'lucide-react';
import { NEWSLETTER_PHRASES } from '../../data/creator';
import { PHOTOS } from '../../lib/images';
import { requestPlay } from '../../lib/socials';
import LiveDot from '../ui/LiveDot';
import Equalizer from '../ui/Equalizer';

function useTypewriter(active: boolean) {
  const [text, setText] = useState('');
  const index = useRef(0);
  const char = useRef(0);
  const deleting = useRef(false);

  useEffect(() => {
    if (!active) return;
    let timer: number;

    const tick = () => {
      const phrase = NEWSLETTER_PHRASES[index.current % NEWSLETTER_PHRASES.length];
      if (!deleting.current) {
        char.current += 1;
        setText(phrase.slice(0, char.current));
        if (char.current === phrase.length) {
          deleting.current = true;
          timer = window.setTimeout(tick, 1600);
          return;
        }
      } else {
        char.current -= 1;
        setText(phrase.slice(0, char.current));
        if (char.current === 0) {
          deleting.current = false;
          index.current += 1;
        }
      }
      timer = window.setTimeout(tick, deleting.current ? 28 : 55);
    };

    timer = window.setTimeout(tick, 120);
    return () => window.clearTimeout(timer);
  }, [active]);

  return text;
}

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState(false);
  const [sent, setSent] = useState(false);
  const typed = useTypewriter(focused && !email);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      localStorage.setItem('newsletter_email', email.trim());
    } catch {
      /* almacenamiento no disponible */
    }
    setSent(true);
  };

  return (
    <section className="bg-gradient-to-b from-amber-50/60 to-ink-100/60 pb-16 pt-2 sm:pb-20">
      <div className="container-page">
        <div className="rounded-[32px] bg-gradient-to-br from-fuchsia-400/50 via-white/15 to-gold-300/45 p-px shadow-[0_42px_95px_-58px_rgba(74,4,78,0.85)]">
          <div className="relative isolate overflow-hidden rounded-[31px] bg-ink-950 text-white">
          <img
            src={PHOTOS.newsletter}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-purple-950 via-ink-950/85 to-fuchsia-950/45" />
          <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-8 top-1/2 hidden h-56 w-56 -translate-y-1/2 rounded-full border border-fuchsia-300/10 lg:block" />
          <div className="grain pointer-events-none absolute inset-0" />

          <div className="relative grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-fuchsia-200">
                <Mail className="h-3.5 w-3.5" /> Boletín
              </p>
              <h2 className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Una vez por semana. <span className="block text-gold-300 sm:inline">Sin relleno.</span>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/55">
                Estrenos, reseñas y lo que vale la pena. Se lee en dos minutos.
              </p>

              {sent ? (
                <div role="status" className="mt-7 inline-flex items-center gap-2.5 rounded-3xl border border-white/15 bg-white/10 px-5 py-3 text-sm text-white">
                  <Check className="h-4 w-4 shrink-0 text-gold-300" />
                  El boletín aún no está activo. Tu correo quedó guardado solo en este navegador.
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Correo electrónico</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      placeholder={typed || 'tu@correo.com'}
                      className="w-full rounded-full border border-white/15 bg-white/[0.07] px-5 py-3.5 text-sm text-white placeholder:text-white/40 backdrop-blur transition-colors focus:border-fuchsia-300/60 focus:bg-white/10 focus:outline-none"
                    />
                  </label>
                  <button type="submit" className="btn btn-gold btn-lg group shrink-0">
                    Suscribirme
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </form>
              )}

              {!sent ? (
                <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">
                  {['1 correo por semana', 'Sin spam', 'Baja cuando quieras'].map((item) => (
                    <li key={item} className="inline-flex items-center gap-1.5">
                      <Check className="h-3 w-3 text-fuchsia-300/80" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="border-t border-white/10 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <LiveDot label="Al aire" size="sm" />
              <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-white">
                La señal no duerme.
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-white/50">
                Radio, música y la mejor selección de openings, 24 horas.
              </p>
              <Equalizer bars={14} className="mt-5 h-7 opacity-80" />
              <button
                type="button"
                onClick={requestPlay}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:border-white/40 hover:bg-white/10"
              >
                <RadioIcon className="h-4 w-4" />
                Escuchar ahora
              </button>
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
