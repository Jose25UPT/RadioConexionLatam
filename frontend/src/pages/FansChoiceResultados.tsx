import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchJson } from '../lib/api';
import { ArrowLeft, Trophy } from 'lucide-react';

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
    const t = setTimeout(() => setWidth(candidate.percentage), 100);
    return () => clearTimeout(t);
  }, [candidate.percentage]);

  return (
    <div
      className={`rounded-xl border p-3 transition-shadow ${
        candidate.is_winner
          ? 'border-amber-300 bg-amber-50 shadow-sm'
          : 'border-stone-100 bg-stone-50'
      }`}
    >
      <div className="mb-2 flex items-center gap-3">
        <span className="w-8 flex-shrink-0 text-center text-xl leading-none">
          {MEDALS[candidate.position - 1] ?? candidate.position}
        </span>
        <p
          className={`flex-1 text-sm font-semibold leading-tight ${
            candidate.is_winner ? 'text-amber-800' : 'text-stone-700'
          }`}
        >
          {candidate.name}
        </p>
        <div className="min-w-[52px] flex-shrink-0 text-right">
          <p className={`text-base font-black leading-none ${candidate.is_winner ? 'text-amber-700' : 'text-stone-600'}`}>
            {candidate.votes.toLocaleString()}
          </p>
          <p className="text-xs text-stone-400">{candidate.percentage}%</p>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${
            candidate.is_winner
              ? 'bg-gradient-to-r from-amber-400 to-yellow-400'
              : 'bg-gradient-to-r from-purple-400 to-fuchsia-400'
          }`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function CategoryCard({ cat }: { cat: Category }) {
  const winner = cat.candidates[0];
  return (
    <div className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-md transition-shadow hover:shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-purple-600 to-fuchsia-600 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex-shrink-0 text-2xl">{CAT_ICONS[cat.id] ?? '🎯'}</span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Categoría {cat.id}</p>
            <h3 className="truncate text-base font-black leading-tight text-white">{cat.name}</h3>
          </div>
        </div>
        <div className="flex-shrink-0 text-right">
          <p className="text-[10px] uppercase tracking-widest text-white/60">Votos</p>
          <p className="text-xl font-black text-white">{cat.total_votes.toLocaleString()}</p>
        </div>
      </div>

      {/* Winner callout */}
      {winner && winner.votes > 0 && (
        <div className="mx-5 mb-2 mt-4 flex items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 px-4 py-2.5">
          <span className="text-2xl">🥇</span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600">Ganador</p>
            <p className="text-sm font-black leading-tight text-amber-800">{winner.name}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-lg font-black text-amber-700">{winner.percentage}%</p>
            <p className="text-[10px] text-amber-500">{winner.votes} votos</p>
          </div>
        </div>
      )}

      {/* All candidates */}
      <div className="space-y-2 px-5 pb-5 pt-2">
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-fuchsia-50 to-pink-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-purple-700 via-fuchsia-700 to-pink-600">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at 60% 50%, rgba(217,70,239,0.3) 0%, transparent 70%)' }}
        />
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white opacity-10" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white opacity-10" />

        <div className="relative z-10 mx-auto max-w-5xl px-6 py-14 text-center">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-white/70 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al inicio
          </Link>

          <div className="mb-3 text-6xl">🏆</div>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-white/60">LATAM Awards</p>
          <h1 className="mb-3 font-display text-4xl font-semibold text-white md:text-5xl">Fans Choice 2026</h1>
          <p className="mb-4 text-lg text-white/80">Resultados Oficiales</p>

          <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/salon-de-la-fama"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              🏅 Ver Salón de la Fama
            </Link>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-5 py-2 text-sm text-white backdrop-blur-sm">
            <span>📅</span>
            <span>Votos válidos hasta el 30 de abril de 2026 · 23:59</span>
          </div>

          {!loading && !fetchError && (
            <p className="mt-3 text-sm text-white/50">
              {totalVotos.toLocaleString()} votos en {data?.categories.length} categorías
            </p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-6xl px-4 py-12">
        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <Trophy className="h-12 w-12 animate-bounce text-purple-300" />
            <p className="animate-pulse font-semibold text-purple-600">Cargando resultados…</p>
          </div>
        )}

        {!loading && fetchError && (
          <div className="mx-auto max-w-md py-20 text-center">
            <p className="mb-4 text-5xl">⚠️</p>
            <h2 className="mb-2 text-xl font-bold text-stone-700">No se pudieron cargar los resultados</h2>
            <p className="break-all rounded-xl bg-stone-100 px-4 py-3 font-mono text-sm text-stone-500">{fetchError}</p>
          </div>
        )}

        {!loading && !fetchError && data && (
          <>
            {/* Summary bar */}
            <div className="mb-10 flex flex-wrap justify-center gap-4">
              {[
                { label: 'Total de votos', value: totalVotos.toLocaleString(), icon: '🗳️' },
                { label: 'Categorías', value: data.categories.length, icon: '🏷️' },
                { label: 'Cierre de votación', value: '30 Abr 2026', icon: '🔒' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex items-center gap-3 rounded-2xl border border-purple-100 bg-white px-5 py-3 shadow-sm"
                >
                  <span className="text-2xl">{s.icon}</span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">{s.label}</p>
                    <p className="text-lg font-black text-stone-800">{s.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Category grid */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {data.categories.map((cat) => (
                <CategoryCard key={cat.id} cat={cat} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
