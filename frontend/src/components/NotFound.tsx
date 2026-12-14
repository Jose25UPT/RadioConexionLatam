import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden bg-gradient-to-b from-amber-50 via-white to-white px-5 py-20">
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 rounded-full bg-fuchsia-200/40 blur-3xl" />

      <div className="relative max-w-lg text-center">
        <p className="font-display text-[104px] font-semibold leading-none tracking-tight text-gradient-brand sm:text-[140px]">
          404
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
          Esta frecuencia no existe
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-stone-500">
          La página que buscas no está disponible o cambió de dirección. Vuelve al inicio o explora las
          últimas noticias.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/" className="btn btn-primary btn-md w-full sm:w-auto">
            <Home className="h-4 w-4" />
            Ir al inicio
          </Link>
          <Link to="/noticias" className="btn btn-outline-light btn-md w-full sm:w-auto">
            <Compass className="h-4 w-4" />
            Ver noticias
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-ghost-light btn-md w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Regresar
          </button>
        </div>
      </div>
    </div>
  );
}
