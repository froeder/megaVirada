/**
 * Frequência histórica APROXIMADA de cada dezena da Mega-Sena (índice 0 = dezena 01).
 * Valores aproximados (≈ 2.900 concursos) — servem só para ponderar os palpites.
 * Para atualizar sem novo deploy, grave o documento `atual` na coleção
 * `estatisticas_megasena_mdv27` com o formato { freq: number[60], concursos?: number }.
 */
export const FREQ_APROX: number[] = [
  // 01-10
  280, 285, 292, 321, 331, 283, 296, 288, 281, 339,
  // 11-20
  300, 278, 290, 295, 289, 286, 313, 284, 282, 297,
  // 21-30
  287, 291, 320, 301, 279, 283, 318, 294, 298, 316,
  // 31-40
  293, 302, 324, 329, 285, 280, 327, 319, 299, 303,
  // 41-50
  290, 317, 296, 314, 288, 281, 292, 277, 305, 289,
  // 51-60
  312, 284, 337, 304, 291, 286, 295, 282, 308, 300,
]

export const CONCURSOS_APROX = 2900

export const ALL_NUMBERS = Array.from({ length: 60 }, (_, i) => i + 1)

export interface StatsData {
  freq: number[]
  concursos: number
  origem: 'local' | 'firestore'
}

export const LOCAL_STATS: StatsData = { freq: FREQ_APROX, concursos: CONCURSOS_APROX, origem: 'local' }

/** Dezenas ordenadas da mais para a menos sorteada. */
export function rankNumbers(freq: number[]): { n: number; f: number }[] {
  return ALL_NUMBERS.map((n) => ({ n, f: freq[n - 1] })).sort((a, b) => b.f - a.f || a.n - b.n)
}
