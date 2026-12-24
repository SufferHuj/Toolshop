export function requireFirst<T>(items: readonly T[], label: string): T {
  const first = items[0];
  if (first === undefined) {
    throw new Error(`Expected non-empty collection for "${label}", but received 0 items.`);
  }
  return first;
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
