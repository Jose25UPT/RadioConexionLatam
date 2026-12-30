import { RotateCw, WifiOff } from 'lucide-react';
import EmptyState from './EmptyState';

/** Fallo de carga: distingue "no hay contenido" de "no se pudo conectar". */
export default function LoadError({ title = 'No pudimos cargar el contenido' }: { title?: string }) {
  return (
    <div role="alert">
      <EmptyState
        tone="light"
        icon={<WifiOff className="h-6 w-6" />}
        title={title}
        description="Revisa tu conexión y vuelve a intentarlo. Si sigue igual, prueba en unos minutos."
        action={
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary btn-md mt-2">
            <RotateCw className="h-4 w-4" />
            Reintentar
          </button>
        }
      />
    </div>
  );
}
