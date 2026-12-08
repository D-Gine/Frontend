export function is_valid(n: number): boolean {
  return typeof n === "number" && !Number.isNaN(n);
}

export function clamp(n: number, min?: number, max?: number) {
  n = min !== undefined && is_valid(min) ? Math.max(min, n) : n;
  n = max !== undefined && is_valid(max) ? Math.min(max, n) : n;
  return n;
}
