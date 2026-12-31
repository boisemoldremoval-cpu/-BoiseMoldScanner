export type Rng = () => number;
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const range = (r: Rng, a: number, b: number) => a + r() * (b - a);
export const int = (r: Rng, a: number, b: number) => Math.floor(range(r, a, b + 1));
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export function weighted<T>(r: Rng, xs: readonly T[], w: (x: T) => number): T {
  let n = r() * xs.reduce((s, x) => s + w(x), 0);
  for (const x of xs) if ((n -= w(x)) <= 0) return x;
  return xs[xs.length - 1];
}
