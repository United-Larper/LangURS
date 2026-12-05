export function chunkText(text: string, maxWords = 180): string[] {
  const sentences = text.trim().match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) ?? [];
  const chunks: string[] = [];
  let current: string[] = [];
  for (const sentence of sentences) {
    for (const word of sentence.trim().split(/\s+/)) {
      if (!word) continue;
      if (current.length === maxWords) {
        chunks.push(current.join(" "));
        current = [];
      }
      current.push(word);
    }
    if (current.length >= 100) {
      chunks.push(current.join(" "));
      current = [];
    }
  }
  if (current.length) chunks.push(current.join(" "));
  return chunks;
}
