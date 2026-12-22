import { ALL_NUMBERS, rankNumbers } from '../data/megasenaStats'

export type Mode = 'quentes' | 'equilibrado' | 'aleatorio'

export const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'quentes', label: 'Mais sorteados', hint: 'Pondera pelas dezenas mais frequentes' },
  { id: 'equilibrado', label: 'Equilibrado', hint: 'Quentes + médias, pares/ímpares 3/3 ou 4/2' },
  { id: 'aleatorio', label: 'Surpresinha', hint: 'Aleatório puro, sem viés' },
]

function weightedPick(pool: number[], weight: (n: number) => number): number {
  const total = pool.reduce((s, n) => s + weight(n), 0)
  let r = Math.random() * total
  for (const n of pool) {
    r -= weight(n)
    if (r <= 0) return n
  }
  return pool[pool.length - 1]
}

function fill(base: number[], size: number, weight: (n: number) => number, allowed?: number[]): number[] {
  const out = [...base]
  while (out.length < size) {
    const pool = (allowed ?? ALL_NUMBERS).filter((n) => !out.includes(n))
    out.push(weightedPick(pool, weight))
  }
  return out
}

const parityOk = (nums: number[]) => {
  const odd = nums.filter((n) => n % 2).length
  return odd >= 2 && odd <= 4
}

/** Gera 6 dezenas ordenadas respeitando as dezenas fixas (até 3). */
export function generate(mode: Mode, fixed: number[], freq: number[]): number[] {
  const base = fixed.slice(0, 3)
  const ranked = rankNumbers(freq)
  const min = Math.min(...freq)
  const hotW = (n: number) => Math.pow(freq[n - 1] - min + 1, 2.2)

  if (mode === 'aleatorio') return fill(base, 6, () => 1).sort((a, b) => a - b)
  if (mode === 'quentes') return fill(base, 6, hotW).sort((a, b) => a - b)

  // equilibrado: quota quentes (top 20) / médias (21-40) / frias, + paridade
  const hot = ranked.slice(0, 20).map((r) => r.n)
  const mid = ranked.slice(20, 40).map((r) => r.n)
  const cold = ranked.slice(40).map((r) => r.n)
  for (let attempt = 0; attempt < 300; attempt++) {
    const nums = [...base]
    const count = (g: number[]) => nums.filter((n) => g.includes(n)).length
    const quota: [number[], number][] = [[hot, 3], [mid, 2], [cold, 1]]
    for (const [group, q] of quota) {
      while (count(group) < q && nums.length < 6) {
        const pool = group.filter((n) => !nums.includes(n))
        if (!pool.length) break
        nums.push(pool[Math.floor(Math.random() * pool.length)])
      }
    }
    const done = fill(nums, 6, () => 1)
    if (parityOk(done)) return done.sort((a, b) => a - b)
  }
  return fill(base, 6, () => 1).sort((a, b) => a - b)
}

export function gameStats(nums: number[], freq: number[]) {
  const top15 = new Set(rankNumbers(freq).slice(0, 15).map((r) => r.n))
  const odd = nums.filter((n) => n % 2).length
  return {
    odd,
    even: nums.length - odd,
    sum: nums.reduce((s, n) => s + n, 0),
    inTop15: nums.filter((n) => top15.has(n)).length,
  }
}
