import { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Headphones, Keyboard, Mic, Palette, PersonStanding } from 'lucide-react';
import { BUDGETS, PICKS, type Pick } from '../../data/creator';
import SectionHeading from '../ui/SectionHeading';
import Chip from '../ui/Chip';

const ICONS: Record<Pick['icon'], typeof BookOpen> = {
  book: BookOpen,
  figure: PersonStanding,
  audio: Headphones,
  keyboard: Keyboard,
  art: Palette,
  mic: Mic,
};

export default function Recommendations() {
  const [budget, setBudget] = useState(BUDGETS[0].id);

  const items = useMemo(() => {
    const range = BUDGETS.find((b) => b.id === budget) ?? BUDGETS[0];
    return range.level === 0 ? PICKS : PICKS.filter((p) => p.level === range.level);
  }, [budget]);

  const gridClass =
    items.length === 1
      ? 'mx-auto max-w-xl sm:grid-cols-1'
      : items.length === 2
        ? 'mx-auto max-w-4xl sm:grid-cols-2'
        : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-amber-50 via-amber-50/80 to-white py-16 sm:py-24">
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-amber-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-16 h-72 w-72 rounded-full bg-fuchsia-200/20 blur-3xl" />

      <div className="container-page relative">
        <SectionHeading
          index="03"
          eyebrow="Guías de compra"
          title={
            <>
              ¿Qué compraría con <span className="text-amber-600">tu presupuesto?</span>
            </>
          }
          description="Sin afiliados ni patrocinios. Solo lo que vale la pena en cada rango."
        />

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-amber-200/70 bg-white/70 p-2 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {BUDGETS.map((b) => (
              <Chip key={b.id} tone="light" active={budget === b.id} onClick={() => setBudget(b.id)}>
                {b.label}
              </Chip>
            ))}
          </div>
          <span className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
            {items.length} {items.length === 1 ? 'guía' : 'guías'}
          </span>
        </div>

        <div key={budget} className={`mt-6 grid gap-4 ${gridClass}`}>
          {items.map((p, i) => {
            const Icon = ICONS[p.icon];
            return (
              <article
                key={p.id}
                style={{ animationDelay: `${i * 45}ms` }}
                className="group relative animate-fade-up overflow-hidden rounded-3xl border border-amber-100 bg-gradient-to-br from-white via-white to-amber-50/70 transition-all duration-500 ease-smooth hover:-translate-y-1.5 hover:border-amber-300 hover:shadow-[0_36px_70px_-40px_rgba(146,64,14,0.55)]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400"
                />

                <div className="relative p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 via-amber-50 to-white text-amber-600 ring-1 ring-amber-200/70 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-display text-[11px] font-bold tabular-nums tracking-[0.18em] text-amber-600/60">
                        /{String(i + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <span className="rounded-full border border-stone-200 bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-stone-500 backdrop-blur">
                      {p.tag}
                    </span>
                  </div>

                  <h3 className="relative mt-6 font-display text-[18px] font-bold leading-snug tracking-tight text-stone-900">
                    {p.name}
                  </h3>
                  <p className="relative mt-2 text-[13px] leading-relaxed text-stone-500">{p.note}</p>

                  <div className="relative mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {Array.from({ length: 4 }, (_, d) => (
                        <span
                          key={d}
                          className={[
                            'h-1.5 rounded-full transition-all duration-300',
                            d < p.level ? 'w-5 bg-amber-400' : 'w-1.5 bg-stone-200',
                          ].join(' ')}
                        />
                      ))}
                      <span className="ml-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-amber-700/70">
                        Nivel {p.level}
                      </span>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 text-stone-300 transition-all duration-300 group-hover:border-amber-300 group-hover:bg-amber-50 group-hover:text-amber-700">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {items.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-amber-200 bg-white/60 px-6 py-12 text-center text-sm text-stone-400">
            Nada por aquí. Prueba otro rango.
          </div>
        )}
      </div>
    </section>
  );
}
