import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Copy, Trash2 } from 'lucide-react';
import { copyText } from '../../lib/format';

interface Opciones {
  tipo: 'eliminar' | 'exito' | 'error';
  titulo: string;
  mensaje?: string;
  /** Dato que el usuario debe copiar antes de cerrar. */
  codigo?: string;
}

type Pendiente = Opciones & { resolver: (aceptado: boolean) => void };

let mostrar: ((p: Pendiente) => void) | null = null;

/** Sustituye a `confirm` y `alert`: se resuelve con `true` solo si se pulsa el botón principal. */
export function dialogo(opciones: Opciones): Promise<boolean> {
  return new Promise((resolver) => (mostrar ? mostrar({ ...opciones, resolver }) : resolver(false)));
}

const ESTILOS = {
  eliminar: { Icono: Trash2, icono: 'bg-red-50 text-red-600', boton: 'bg-red-600 text-white hover:bg-red-700', texto: 'Eliminar' },
  exito: { Icono: CheckCircle2, icono: 'bg-emerald-50 text-emerald-600', boton: 'btn-primary', texto: 'Entendido' },
  error: { Icono: AlertCircle, icono: 'bg-red-50 text-red-600', boton: 'btn-primary', texto: 'Entendido' },
};

export default function DialogoHost() {
  const ref = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState<Pendiente | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    mostrar = (p) => {
      setCopiado(false);
      setActual((previo) => {
        previo?.resolver(false);
        return p;
      });
    };
    return () => {
      mostrar = null;
    };
  }, []);

  useEffect(() => {
    if (actual && !ref.current?.open) ref.current?.showModal();
  }, [actual]);

  if (!actual) return null;

  const { Icono, icono, boton, texto } = ESTILOS[actual.tipo];
  const cerrar = (aceptado: boolean) => {
    ref.current?.close();
    actual.resolver(aceptado);
    setActual(null);
  };

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="dialogo-titulo"
      aria-describedby="dialogo-mensaje"
      onCancel={(e) => {
        e.preventDefault();
        cerrar(false);
      }}
      onClick={(e) => {
        // Un clic fuera no debe hacer perder un dato que aún no se copió.
        if (e.target === e.currentTarget && !actual.codigo) cerrar(false);
      }}
      className="dialogo m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 text-stone-800 shadow-2xl"
    >
      <div className="p-6 text-center sm:p-8">
        <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${icono}`}>
          <Icono className="h-7 w-7" />
        </span>
        <h2 id="dialogo-titulo" className="mt-5 font-display text-xl font-semibold text-stone-900">
          {actual.titulo}
        </h2>
        <p id="dialogo-mensaje" className="mt-2 text-sm leading-relaxed text-stone-600">
          {actual.mensaje?.replace(/^HTTP \d+:?\s*/, '')}
        </p>
        {actual.codigo ? (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-2 pl-4">
            <code className="select-all break-all text-left text-base font-semibold">{actual.codigo}</code>
            <button
              type="button"
              onClick={async () => setCopiado(await copyText(actual.codigo!))}
              className="btn btn-md btn-outline-light shrink-0"
            >
              <Copy className="h-4 w-4" />
              <span aria-live="polite">{copiado ? 'Copiada' : 'Copiar'}</span>
            </button>
          </div>
        ) : null}
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {/* Va primero para recibir el foco: Enter no elimina por accidente. */}
          {actual.tipo === 'eliminar' ? (
            <button type="button" onClick={() => cerrar(false)} className="btn btn-lg btn-outline-light sm:flex-1">
              Cancelar
            </button>
          ) : null}
          <button type="button" onClick={() => cerrar(true)} className={`btn btn-lg sm:flex-1 ${boton}`}>
            {texto}
          </button>
        </div>
      </div>
    </dialog>
  );
}
