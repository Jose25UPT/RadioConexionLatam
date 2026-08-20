export function truncateWords(text: string | undefined | null, maxWords = 50): string {
  if (!text) return '';
  const plain = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  const words = plain.split(/\s+/);
  if (words.length <= maxWords) return plain;
  return words.slice(0, maxWords).join(' ') + '…';
}
