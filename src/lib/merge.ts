/** Appends only the items whose id is not already in the list. Overlapping fetches can return the same message twice. */
export function mergeById<T extends { id: number }>(current: T[], incoming: T[]): T[] {
  const seen = new Set(current.map((x) => x.id));
  const fresh = incoming.filter((x) => !seen.has(x.id));
  return fresh.length ? [...current, ...fresh] : current;
}
