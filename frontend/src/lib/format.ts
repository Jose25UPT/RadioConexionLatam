import { API_BASE } from './api';

/** Convierte un texto en slug legible para URLs. */
export function slugify(texto: string): string {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Resuelve rutas de medios relativas contra la API. */
export function mediaUrl(path?: string | null, fallback = '/logo.jpg'): string {
  if (!path) return fallback;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** Las fechas sin hora son días locales; `new Date` las leería en UTC y restaría un día en América. */
function parseFecha(fecha: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(fecha) ? `${fecha}T00:00:00` : fecha);
}

/** Fecha corta: 12 mar 2026 */
export function formatFecha(fecha?: string | null): string {
  if (!fecha) return '';
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Fecha larga: 12 de marzo de 2026 */
export function formatFechaLarga(fecha?: string | null): string {
  if (!fecha) return '';
  const d = parseFecha(fecha);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Tiempo relativo breve: ahora, 5m, 3h, 2d */
export function timeAgo(fecha?: string | null): string {
  if (!fecha) return '';
  const diff = Date.now() - new Date(fecha).getTime();
  if (Number.isNaN(diff)) return '';
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'ahora';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d`;
  return formatFecha(fecha);
}

// Re-export para que la UI importe utilidades de texto desde un único módulo.
export { truncateWords } from './text';

/** Copia texto al portapapeles con fallback silencioso. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
