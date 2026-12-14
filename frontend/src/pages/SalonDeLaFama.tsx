import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Filter, Medal, Star, Trophy, Users } from 'lucide-react';
import { API_BASE } from '../lib/api';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';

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
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-600 via-brand-500 to-gold-500 font-display text-3xl font-semibold text-white select-none">
      {ini.toUpperCase()}
    </div>
  );
}

function ParticipanteCard({ p }: { p: Participante }) {
  const [imgError, setImgError] = useState(false);
  const src = p.imagen_url ? (p.imagen_url.startsWith('http') ? p.imagen_url : `${API_BASE}${p.imagen_url}`) : null;

  return (
    <div
      className={[
        'group relative overflow-hidden rounded-3xl border transition-all duration-500 ease-smooth hover:-translate-y-1',
        p.es_ganador
          ? 'border-gold-300/40 bg-gradient-to-b from-gold-500/[0.10] to-ink-900/80 shadow-gold'
          : 'border-white/[0.07] bg-ink-900/60 hover:border-white/20',
      ].join(' ')}
    >
      <div className="relative aspect-square overflow-hidden">
        {src && !imgError ? (
          <img
            src={src}
            alt={p.nombre}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <Iniciales nombre={p.nombre} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/10 to-transparent" />

        {p.es_ganador ? (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-gold-300/40 bg-ink-950/75 px-2 py-1 text-[9px] font-bold uppercase tracking-label text-gold-200 backdrop-blur">
            <Trophy className="h-2.5 w-2.5" /> Ganador
          </span>
        ) : null}
      </div>

      <div className="p-3.5">
        <p className="truncate text-[13px] font-semibold leading-tight text-white">{p.nombre}</p>
        {p.categoria_nombre ? (
          <p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-wide text-brand-300/80">
            {p.categoria_nombre}
          </p>
        ) : null}
        {p.periodo_tiempo ? <p className="mt-0.5 text-[10px] text-white/30">{p.periodo_tiempo}</p> : null}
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
        setEventos(Array.isArray(ev) ? ev : []);
        setCategorias(Array.isArray(cats) ? cats : []);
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
    <div className="relative pb-24">
      <div className="pointer-events-none absolute -right-32 top-0 h-80 w-80 glow-gold opacity-30 blur-3xl" />

      {/* Cabecera */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(70%_100%_at_50%_0%,rgba(223,169,75,0.14),transparent_70%)]" />
        <div className="container-page relative py-14 text-center">
          <Link
            to="/fans-choice-resultados"
            className="mb-8 inline-flex items-center gap-1.5 text-[12px] font-medium text-white/40 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver a resultados
          </Link>

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-gold-300/25 bg-gradient-to-br from-gold-500/20 to-transparent">
            <Trophy className="h-9 w-9 text-gold-300" />
          </div>

          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30">Radio Conexión Latam</p>
          <h1 className="mt-3 font-display text-4xl font-semibold sm:text-6xl">
            Salón de la <span className="text-gradient-gold italic">Fama</span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/45">
            Un reconocimiento a quienes marcaron la escena a lo largo de los años.
          </p>
        </div>
      </section>

      <div className="container-page relative">
        {/* Filtros */}
        {!loading && !error && eventos.length > 0 ? (
          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
            <span className="inline-flex items-center gap-2 pl-2 text-[10px] font-semibold uppercase tracking-label text-white/30">
              <Filter className="h-3.5 w-3.5" /> Filtrar
            </span>

            <select
              value={anioSeleccionado ?? ''}
              onChange={(e) => {
                setAnioSeleccionado(Number(e.target.value));
                setCategoriaSeleccionada(null);
              }}
              className="select-dark !rounded-full"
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
              className="select-dark !rounded-full"
            >
              <option value="">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>

            <span className="ml-auto inline-flex items-center gap-1.5 pr-2 text-[11px] text-white/30">
              <Users className="h-3.5 w-3.5" />
              {participantesFiltrados.length} participante{participantesFiltrados.length !== 1 ? 's' : ''}
            </span>
          </div>
        ) : null}

        {/* Contenido */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square w-full" rounded="rounded-3xl" />
                  <Skeleton className="h-3 w-4/5" rounded="rounded-full" />
                  <Skeleton className="h-3 w-2/5" rounded="rounded-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <EmptyState
              icon={<Medal className="h-6 w-6" />}
              title="No se pudo cargar el contenido"
              description={error}
            />
          ) : eventos.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-6 w-6" />}
              title="Aún no hay eventos registrados"
              description="El Salón de la Fama se irá completando próximamente."
            />
          ) : eventoActual ? (
            <>
              {ganadores.length > 0 ? (
                <section className="mb-14">
                  <div className="mb-6 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-gold-300/25 bg-gold-500/10 text-gold-300">
                      <Star className="h-4 w-4 fill-current" />
                    </span>
                    <h2 className="font-display text-2xl font-semibold text-white">Ganadores</h2>
                    <span className="h-px flex-1 bg-gradient-to-r from-gold-300/30 to-transparent" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {ganadores.map((p) => (
                      <ParticipanteCard key={p.id} p={p} />
                    ))}
                  </div>
                </section>
              ) : null}

              {resto.length > 0 ? (
                <section>
                  {ganadores.length > 0 ? (
                    <div className="mb-6 flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/50">
                        <Users className="h-4 w-4" />
                      </span>
                      <h2 className="font-display text-2xl font-semibold text-white">Participantes</h2>
                      <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
                    </div>
                  ) : null}
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {resto.map((p) => (
                      <ParticipanteCard key={p.id} p={p} />
                    ))}
                  </div>
                </section>
              ) : null}

              {participantesFiltrados.length === 0 ? (
                <EmptyState
                  icon={<Filter className="h-6 w-6" />}
                  title="Sin participantes"
                  description="No hay participantes para los filtros seleccionados."
                />
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
