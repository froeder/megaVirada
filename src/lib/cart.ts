/** Quantas unidades de `price` ainda cabem em `remaining` (tolera meio centavo de erro de ponto flutuante). */
export function maxAffordable(price: number, remaining: number): number {
  if (price <= 0) return Infinity
  return Math.floor((Math.max(0, remaining) + 0.005) / price)
}
