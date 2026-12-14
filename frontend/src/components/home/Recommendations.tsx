import { useMemo, useState } from 'react';
import { BookOpen, Headphones, Keyboard, Mic, Palette, PersonStanding } from 'lucide-react';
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

  return (
    <section className="bg-gradient-to-b from-amber-50 via-amber-50/80 to-white py-16 sm:py-24">
      <div className="container-page">
        <SectionHeading
          eyebrow="Guías de compra"
          title={
            <>
              ¿Qué compraría con <span className="text-amber-600">tu presupuesto?</span>
            </>
          }
          description="Sin afiliados ni patrocinios. Solo lo que vale la pena en cada rango."
        />

        <div className="mt-8 flex flex-wrap items-center gap-2">
          {BUDGETS.map((b) => (
            <Chip key={b.id} tone="light" active={budget === b.id} onClick={() => setBudget(b.id)}>
              {b.label}
            </Chip>
          ))}
          <span className="ml-auto text-[11px] text-stone-400">
            {items.length} {items.length === 1 ? 'guía' : 'guías'}
          </span>
        </div>

        <div key={budget} className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => {
            const Icon = ICONS[p.icon];
            return (
              <article
                key={p.id}
                style={{ animationDelay: `${i * 45}ms` }}
                className="group animate-fade-up rounded-2xl border border-amber-100 bg-white p-6 transition-all duration-300 ease-smooth hover:-translate-y-1 hover:border-amber-300 hover:shadow-[0_26px_55px_-38px_rgba(146,64,14,0.55)]"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-colors group-hover:bg-amber-100">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-stone-400">
                    {p.tag}
                  </span>
                </div>

                <h3 className="mt-5 font-display text-[15px] font-bold leading-snug tracking-tight text-stone-900">
                  {p.name}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-stone-500">{p.note}</p>
              </article>
            );
          })}
        </div>

        {items.length === 0 && (
          <p className="mt-12 text-center text-sm text-stone-400">
            Nada por aquí. Prueba otro rango.
          </p>
        )}
      </div>
    </section>
  );
}
