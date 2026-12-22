import { lsGet, lsSet } from './storage'

/** Taxas oficiais do Banco Central do Brasil (API pública SGS, com CORS). */
export interface OfficialRates {
  /** CDI anualizado (base 252) — SGS 4389, % a.a. */
  cdiAA: number
  /** Poupança: rendimento mensal — SGS 195, % a.m. */
  poupancaMes: number
  /** Poupança equivalente em % a.a. */
  poupancaAA: number
  /** data de referência (dd/mm/aaaa) */
  data: string
  fetchedAt: number
}

const BASE = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs'
const TTL = 12 * 3600 * 1000

async function last(serie: number): Promise<{ data: string; valor: number }> {
  const r = await fetch(`${BASE}.${serie}/dados/ultimos/1?formato=json`)
  if (!r.ok) throw new Error(`BCB ${serie}: HTTP ${r.status}`)
  const [row] = (await r.json()) as { data: string; valor: string }[]
  return { data: row.data, valor: Number(row.valor) }
}

export async function fetchOfficialRates(force = false): Promise<OfficialRates> {
  const cached = lsGet<OfficialRates | null>('bcb', null)
  if (!force && cached && Date.now() - cached.fetchedAt < TTL) return cached
  const [cdi, poup] = await Promise.all([last(4389), last(195)])
  const r: OfficialRates = {
    cdiAA: cdi.valor,
    poupancaMes: poup.valor,
    poupancaAA: Math.round((Math.pow(1 + poup.valor / 100, 12) - 1) * 10000) / 100,
    data: cdi.data,
    fetchedAt: Date.now(),
  }
  lsSet('bcb', r)
  return r
}
