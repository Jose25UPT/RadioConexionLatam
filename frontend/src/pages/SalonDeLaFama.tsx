import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trophy, Star, Filter } from 'lucide-react';
import { API_BASE } from '../lib/api';

interface Participante {
  id: number;
  nombre: string;
  periodo_tiempo: string | null;
  es_ganador: boolean;
  imagen_url: string | null;
  categoria_id: number;
  categoria_nombre: string | null;
}

interface Evento {
  id: number;
  anio: number;
  titulo_evento: string;
  participantes: Participante[];
}

interface Categoria {
  id: number;
  nombre: string;
}

function Iniciales({ nombre }: { nombre: string }) {
  const partes = nombre.trim().split(' ');
  const ini = partes.length >= 2 ? partes[0][0] + partes[1][0] : nombre.slice(0, 2);
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-purple-600 to-fuchsia-600 font-display text-3xl font-semibold text-white select-none">
      {ini.toUpperCase()}
    </div>
  );
}

function ParticipanteCard({ p }: { p: Participante }) {
  const [imgError, setImgError] = useState(false);
  const src = p.imagen_url
    ? p.imagen_url.startsWith('http')
      ? p.imagen_url
      : `${API_BASE}${p.imagen_url}`
    : null;

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
        p.es_ganador ? 'border-amber-300 ring-1 ring-amber-200' : 'border-purple-100'
      }`}
    >
      <div className="aspect-square w-full overflow-hidden">
        {src && !imgError ? (
          <img
            src={src}
            alt={p.nombre}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Iniciales nombre={p.nombre} />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        {p.es_ganador && (
          <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Ganador
          </span>
        )}
        <p className="text-sm font-bold leading-tight text-stone-800">{p.nombre}</p>
        {p.categoria_nombre && <p className="text-xs font-semibold text-purple-600">{p.categoria_nombre}</p>}
        {p.periodo_tiempo && <p className="text-xs text-stone-400">{p.periodo_tiempo}</p>}
      </div>
    </div>
  );
}

export default function SalonDeLaFama() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [anioSeleccionado, setAnioSeleccionado] = useState<number | null>(null);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [evRes, catRes] = await Promise.all([
          fetch('/api/timeline/eventos'),
          fetch('/api/timeline/categorias'),
        ]);
        if (!evRes.ok || !catRes.ok) throw new Error('Error cargando datos');
        const ev: Evento[] = await evRes.json();
        const cats: Categoria[] = await catRes.json();
        setEventos(ev);
        setCategorias(cats);
        if (ev.length > 0) setAnioSeleccionado(ev[0].anio);
      } catch (e: any) {
        setError(e?.message || 'Error cargando el Salón de la Fama');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const eventoActual = useMemo(
    () => eventos.find((e) => e.anio === anioSeleccionado) ?? null,
    [eventos, anioSeleccionado],
  );

  const participantesFiltrados = useMemo(() => {
    if (!eventoActual) return [];
    return categoriaSeleccionada
      ? eventoActual.participantes.filter((p) => p.categoria_id === categoriaSeleccionada)
      : eventoActual.participantes;
  }, [eventoActual, categoriaSeleccionada]);

  const ganadores = participantesFiltrados.filter((p) => p.es_ganador);
  const resto = participantesFiltrados.filter((p) => !p.es_ganador);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-fuchsia-50 to-pink-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-purple-800 via-fuchsia-700 to-pink-600">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at 40% 50%, rgba(217,70,239,0.3) 0%, transparent 70%)' }}
        />
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white opacity-10" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white opacity-10" />

        <div className="relative z-10 mx-auto max-w-5xl px-6 py-14 text-center">
          <Link
            to="/fans-choice-resultados"
            className="mb-6 inline-flex items-center gap-2 text-sm text-white/70 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Volver a Resultados
          </Link>

          <div className="mb-3 text-6xl">🏅</div>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-white/60">Radio Conexión Latam</p>
          <h1 className="mb-3 font-display text-4xl font-semibold text-white md:text-5xl">Salón de la Fama</h1>
          <p className="text-lg text-white/80">Reconociendo la excelencia a través de los años</p>
        </div>
      </div>

      {/* Filtros */}
      {!loading && !error && eventos.length > 0 && (
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-6">
          <Filter className="h-4 w-4 flex-shrink-0 text-purple-400" />

          <select
            value={anioSeleccionado ?? ''}
            onChange={(e) => {
              setAnioSeleccionado(Number(e.target.value));
              setCategoriaSeleccionada(null);
            }}
            className="cursor-pointer rounded-full border border-purple-200 bg-white px-4 py-2 text-sm font-semibold text-purple-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
          >
            {eventos.map((ev) => (
              <option key={ev.id} value={ev.anio}>
                {ev.titulo_evento} ({ev.anio})
              </option>
            ))}
          </select>

          <select
            value={categoriaSeleccionada ?? ''}
            onChange={(e) => setCategoriaSeleccionada(e.target.value ? Number(e.target.value) : null)}
            className="cursor-pointer rounded-full border border-fuchsia-200 bg-white px-4 py-2 text-sm font-semibold text-fuchsia-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-fuchsia-300"
          >
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>

          <span className="ml-auto text-xs text-stone-400">
            {participantesFiltrados.length} participante{participantesFiltrados.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Contenido */}
      <div className="mx-auto max-w-6xl px-4 pb-16">
        {loading && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <Trophy className="h-12 w-12 animate-bounce text-purple-300" />
            <p className="animate-pulse font-semibold text-purple-600">Cargando el Salón de la Fama…</p>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-md py-20 text-center">
            <p className="mb-4 text-5xl">⚠️</p>
            <h2 className="mb-2 text-xl font-bold text-stone-700">No se pudo cargar el contenido</h2>
            <p className="rounded-xl bg-stone-100 px-4 py-3 font-mono text-sm text-stone-500">{error}</p>
          </div>
        )}

        {!loading && !error && eventos.length === 0 && (
          <div className="py-24 text-center">
            <p className="mb-4 text-5xl">🏅</p>
            <h2 className="mb-2 text-xl font-bold text-stone-600">Aún no hay eventos registrados</h2>
            <p className="text-sm text-stone-400">El Salón de la Fama se irá completando próximamente.</p>
          </div>
        )}

        {!loading && !error && eventoActual && (
          <>
            {ganadores.length > 0 && (
              <section className="mb-10">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-amber-700">
                  <Star className="h-5 w-5 fill-amber-500 text-amber-500" /> Ganadores
                </h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {ganadores.map((p) => (
                    <ParticipanteCard key={p.id} p={p} />
                  ))}
                </div>
              </section>
            )}

            {resto.length > 0 && (
              <section>
                {ganadores.length > 0 && <h2 className="mb-4 text-lg font-black text-stone-600">Participantes</h2>}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {resto.map((p) => (
                    <ParticipanteCard key={p.id} p={p} />
                  ))}
                </div>
              </section>
            )}

            {participantesFiltrados.length === 0 && (
              <div className="py-16 text-center">
                <p className="text-sm text-stone-400">No hay participantes para los filtros seleccionados.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
