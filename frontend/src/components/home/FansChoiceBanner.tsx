import { Link } from 'react-router-dom';
import { ArrowRight, Medal, Trophy } from 'lucide-react';

export default function FansChoiceBanner() {
  return (
    <section className="relative border-t border-white/[0.06] bg-ink-950 py-14 sm:py-16">
      <div className="container-page">
        <div className="grain relative overflow-hidden rounded-[32px] border border-gold-300/15 bg-gradient-to-br from-ink-900 via-ink-850 to-ink-900 p-7 sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 glow-gold opacity-60 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 glow-brand opacity-30 blur-2xl" />
          <div className="absolute inset-x-10 top-0 h-px bg-gold-line" />

          <div className="relative grid items-center gap-9 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-gold-300/25 bg-gold-500/10 px-3 py-1.5">
                <Trophy className="h-3.5 w-3.5 text-gold-300" />
                <span className="text-[10px] font-bold uppercase tracking-label text-gold-200">
                  LATAM Awards · Fans Choice 2026
                </span>
              </div>

              <h2 className="mt-5 font-display text-3xl font-semibold leading-[1.1] text-white sm:text-4xl">
                Ya tenemos <span className="text-gradient-gold italic">ganadores.</span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/50 sm:text-[15px]">
                Las votaciones cerraron el 30 de abril. Descubre quiénes se llevaron el reconocimiento
                de los fans en cada categoría.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to="/fans-choice-resultados" className="btn btn-gold btn-lg group">
                  <Trophy className="h-4 w-4" />
                  Ver resultados
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link to="/salon-de-la-fama" className="btn btn-outline btn-lg">
                  <Medal className="h-4 w-4" />
                  Salón de la Fama
                </Link>
              </div>
            </div>

            {/* Medallón decorativo */}
            <div className="relative mx-auto hidden h-56 w-56 shrink-0 items-center justify-center lg:flex">
              <div className="absolute inset-0 rounded-full border border-gold-300/20" />
              <div className="absolute inset-4 rounded-full border border-dashed border-gold-300/15" />
              <div className="absolute inset-10 rounded-full bg-gradient-to-br from-gold-300/20 via-transparent to-brand-500/20 blur-md" />
              <Trophy className="relative h-20 w-20 text-gold-300 drop-shadow-[0_8px_30px_rgba(223,169,75,0.45)]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
