// Contenido editorial curado de la casa. Sin precios exactos ni afiliados:
// cada recomendación pertenece a una franja de presupuesto, no a una tienda.

export type Pick = {
  id: string;
  name: string;
  tag: string;
  note: string;
  icon: 'book' | 'figure' | 'audio' | 'keyboard' | 'art' | 'mic';
  level: number;
};

export const PICKS: Pick[] = [
  {
    id: 'tomo',
    name: 'Un tomo para probar',
    tag: 'Manga',
    note: 'Si no te engancha, no perdiste una colección entera.',
    icon: 'book',
    level: 1,
  },
  {
    id: 'figura',
    name: 'Figura de escritorio',
    tag: 'Colección',
    note: 'Pequeña y sin vitrina. Donde quepa, se queda.',
    icon: 'figure',
    level: 1,
  },
  {
    id: 'artbook',
    name: 'Artbook de producción',
    tag: 'Arte',
    note: 'Bocetos y fondos que nunca salieron en el Blu-ray.',
    icon: 'art',
    level: 2,
  },
  {
    id: 'audifonos',
    name: 'Audífonos cerrados',
    tag: 'Setup',
    note: 'La radio suena distinta cuando no se escapa el bajo.',
    icon: 'audio',
    level: 2,
  },
  {
    id: 'teclado',
    name: 'Teclado mecánico',
    tag: 'Setup',
    note: 'Escribir análisis a las dos de la mañana tiene su sonido.',
    icon: 'keyboard',
    level: 3,
  },
  {
    id: 'micro',
    name: 'Micrófono de streaming',
    tag: 'Radio',
    note: 'La voz importa más que la cámara. Siempre.',
    icon: 'mic',
    level: 4,
  },
];

export const BUDGETS = [
  { id: 'all', label: 'Todo', level: 0 },
  { id: 'b1', label: 'Hasta S/100', level: 1 },
  { id: 'b2', label: 'S/100 a 300', level: 2 },
  { id: 'b3', label: 'S/300 a 500', level: 3 },
  { id: 'b4', label: 'Más de S/500', level: 4 },
];

export const NEWSLETTER_PHRASES = [
  'tu@correo.com',
  'un correo, cero spam',
  'entérate antes que nadie',
  '¿vemos el próximo estreno?',
];
