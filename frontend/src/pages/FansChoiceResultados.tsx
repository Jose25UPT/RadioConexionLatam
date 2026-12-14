import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Crown, Medal, Trophy, Vote } from 'lucide-react';
import { fetchJson } from '../lib/api';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';

interface Candidate {
  position: number;
  name: string;
  votes: number;
  percentage: number;
  is_winner: boolean;
}

interface Category {
  id: number;
  name: string;
  total_votes: number;
  candidates: Candidate[];
}

interface ResultsData {
  categories: Category[];
  cutoff_date: string;
  total_records: number;
  generated_at: string;
  error?: string;
}

const CAT_ICONS: Record<number, string> = {
  1: '🎭', 2: '📣', 3: '🏪', 4: '📹', 5: '🎉',
  6: '🎵', 7: '🎮', 8: '⭐', 9: '📺', 10: '📰',
};

const MEDALS = ['🥇', '🥈', '🥉'];

function BarResult({ candidate }: { candidate: Candidate }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(candidate.percentage), 120);
    return () => clearTimeout(t);
  }, [candidate.percentage]);

  return (
    <div
      className={[
        'rounded-2xl border px-3.5 py-3 transition-colors',
        candidate.is_winner
          ? 'border-gold-300/30 bg-gold-500/[0.07]'
          : 'border-white/[0.05] bg-white/[0.015]',
      ].join(' ')}
    >
      <div className="mb-2 flex items-center gap-3">
        <span className="w-7 shrink-0 text-center text-base leading-none">
          {MEDALS[candidate.position - 1] ?? (
            <span className="text-[11px] font-semibold text-white/30">{candidate.position}</span>
          )}
        </span>
        <p
          className={[
            'min-w-0 flex-1 truncate text-[12.5px] font-medium leading-tight',
            candidate.is_winner ? 'text-gold-100' : 'text-white/65',
          ].join(' ')}
        >
          {candidate.name}
        </p>
        <div className="shrink-0 text-right">
          <p
            className={[
              'text-[13px] font-bold leading-none tabular-nums',
              candidate.is_winner ? 'text-gold-300' : 'text-white/60',
            ].join(' ')}
          >
            {candidate.votes.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[9px] text-white/25">{candidate.percentage}%</p>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={[
            'h-full rounded-full transition-all duration-1000 ease-out',
            candidate.is_winner
              ? 'bg-gradient-to-r from-gold-300 to-gold-500'
              : 'bg-gradient-to-r from-brand-600 to-brand-400',
          ].join(' ')}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function CategoryCard({ cat }: { cat: Category }) {
  const winner = cat.candidates[0];
  return (
    <div className="overflow-hidden rounded-3xl border border-white/[0.07] bg-ink-900/60 transition-shadow duration-500 hover:shadow-card">
      <div className="relative flex items-center justify-between gap-3 border-b border-white/[0.06] bg-gradient-to-r from-brand-500/[0.08] to-transparent px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-lg">
            {CAT_ICONS[cat.id] ?? '🎯'}
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-label text-white/25">Categoría {cat.id}</p>
            <h3 className="truncate font-display text-[15px] font-semibold leading-tight text-white">{cat.name}</h3>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[9px] uppercase tracking-label text-white/25">Votos</p>
          <p className="text-lg font-bold leading-none tabular-nums text-white">{cat.total_votes.toLocaleString()}</p>
        </div>
      </div>

      {winner && winner.votes > 0 ? (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl border border-gold-300/25 bg-gradient-to-r from-gold-500/[0.10] to-transparent px-4 py-3">
          <Crown className="h-5 w-5 shrink-0 text-gold-300" />
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-label text-gold-400/80">Ganador</p>
            <p className="truncate text-[13px] font-semibold leading-tight text-gold-100">{winner.name}</p>
          </div>
          <div className="ml-auto shrink-0 text-right">
            <p className="text-base font-bold leading-none text-gold-300">{winner.percentage}%</p>
            <p className="text-[9px] text-white/30">{winner.votes} votos</p>
          </div>
        </div>
      ) : null}

      <div className="space-y-2 p-4">
        {cat.candidates.map((cand) => (
          <BarResult key={cand.name} candidate={cand} />
        ))}
      </div>
    </div>
  );
}

export default function FansChoiceResultados() {
  const [data, setData] = useState<ResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetchJson<ResultsData>('/api/fanschoice/resultados');
        if (res.error) setFetchError(res.error);
        setData(res);
      } catch (e: any) {
        setFetchError(e?.message || 'Error cargando resultados');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totalVotos = data?.categories.reduce((s, c) => s + c.total_votes, 0) ?? 0;

  return (
    <div className="relative pb-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-[680px] -translate-x-1/2 glow-gold opacity-25 blur-3xl" />

      {/* Cabecera */}
      <section className="container-page relative pt-10 sm:pt-14">
        <div className="text-center">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-[12px] font-medium text-white/40 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al inicio
          </Link>

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-gold-300/25 bg-gradient-to-br from-gold-500/20 to-transparent">
            <Trophy className="h-9 w-9 text-gold-300" />
          </div>

          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gold-300/70">LATAM Awards</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-6xl">
            Fans Choice <span className="text-gradient-gold italic">2026</span>
          </h1>
          <p className="mt-3 text-sm text-white/45 sm:text-base">Resultados oficiales de la comunidad</p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[11px] text-white/50">
              <CalendarDays className="h-3.5 w-3.5" />
              Votos válidos hasta el 30 de abril de 2026 · 23:59
            </span>
            <Link to="/salon-de-la-fama" className="btn btn-gold btn-md">
              <Medal className="h-4 w-4" /> Salón de la Fama
            </Link>
          </div>
        </div>
      </section>

      <div className="container-page relative mt-12">
        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="rounded-3xl border border-white/[0.06] p-5">
                <Skeleton className="h-10 w-2/3" rounded="rounded-full" />
                <Skeleton className="mt-5 h-16 w-full" rounded="rounded-2xl" />
                <Skeleton className="mt-3 h-12 w-full" rounded="rounded-2xl" />
                <Skeleton className="mt-3 h-12 w-full" rounded="rounded-2xl" />
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <EmptyState icon={<Trophy className="h-6 w-6" />} title="No se pudieron cargar los resultados" description={fetchError} />
        ) : data ? (
          <>
            {/* Resumen */}
            <div className="mb-10 grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Total de votos', value: totalVotos.toLocaleString(), icon: <Vote className="h-4 w-4" /> },
                { label: 'Categorías', value: data.categories.length, icon: <Trophy className="h-4 w-4" /> },
                { label: 'Cierre de votación', value: '30 Abr 2026', icon: <CalendarDays className="h-4 w-4" /> },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-4"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-300/20 bg-gold-500/10 text-gold-300">
                    {s.icon}
                  </span>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-label text-white/30">{s.label}</p>
                    <p className="font-display text-lg font-semibold text-white">{s.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Categorías */}
            <div className="grid gap-6 lg:grid-cols-2">
              {data.categories.map((cat) => (
                <CategoryCard key={cat.id} cat={cat} />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
