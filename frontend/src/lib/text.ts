export function truncateWords(text: string | undefined | null, maxWords = 50): string {
  if (!text) return '';
  const plain = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  const words = plain.split(/\s+/);
  if (words.length <= maxWords) return plain;
  return words.slice(0, maxWords).join(' ') + '…';
}

/** Indica si el cuerpo de una noticia incluye un video incrustado. */
export function hasVideo(html?: string | null): boolean {
  return /<(oembed|iframe|video)\b/i.test(html || '');
}
