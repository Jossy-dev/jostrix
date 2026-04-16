export function splitWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function getRevealRange(
  index: number,
  total: number,
  start = 0.08,
  end = 0.78,
) {
  const safeTotal = Math.max(total, 1);
  const segment = (end - start) / safeTotal;
  const from = start + segment * index;
  const to = Math.min(end, from + segment * 1.1);

  return [from, to] as const;
}
