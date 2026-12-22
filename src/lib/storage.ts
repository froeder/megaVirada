import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { COL, db } from './firebase'

/** Persistência com Firestore (quando configurado) e fallback transparente em localStorage. */

const PREFIX = 'mdv27:'

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(PREFIX + key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
export function lsSet(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* quota / modo privado */
  }
}

export function deviceId(): string {
  let id = lsGet<string>('deviceId', '')
  if (!id) {
    id = crypto.randomUUID()
    lsSet('deviceId', id)
  }
  return id
}

export interface SavedGame {
  id: string
  numeros: number[]
  modo: string
  criadoEm: number
}

export async function listGames(): Promise<SavedGame[]> {
  const local = lsGet<SavedGame[]>('jogos', [])
  if (!db) return local
  try {
    const snap = await getDocs(query(collection(db, COL.jogos), where('deviceId', '==', deviceId())))
    const remote = snap.docs.map((d) => ({ ...(d.data() as Omit<SavedGame, 'id'>), id: d.id }))
    return remote.sort((a, b) => b.criadoEm - a.criadoEm)
  } catch (e) {
    console.warn('[firestore] listGames', e)
    return local
  }
}

export async function saveGame(g: Omit<SavedGame, 'id'>): Promise<SavedGame> {
  let saved: SavedGame = { ...g, id: crypto.randomUUID() }
  if (db) {
    try {
      const ref = await addDoc(collection(db, COL.jogos), { ...g, deviceId: deviceId() })
      saved = { ...g, id: ref.id }
    } catch (e) {
      console.warn('[firestore] saveGame', e)
    }
  }
  lsSet('jogos', [saved, ...lsGet<SavedGame[]>('jogos', [])])
  return saved
}

export async function removeGame(id: string) {
  lsSet('jogos', lsGet<SavedGame[]>('jogos', []).filter((g) => g.id !== id))
  if (db) {
    try {
      await deleteDoc(doc(db, COL.jogos, id))
    } catch (e) {
      console.warn('[firestore] removeGame', e)
    }
  }
}

/** Estatísticas atualizadas: documento `atual` em estatisticas_megasena_mdv27 → { freq: number[60], concursos } */
export async function fetchRemoteStats(): Promise<{ freq: number[]; concursos: number } | null> {
  if (!db) return null
  try {
    const snap = await getDoc(doc(db, COL.estatisticas, 'atual'))
    const d = snap.data()
    if (snap.exists() && Array.isArray(d?.freq) && d.freq.length === 60) {
      return { freq: d.freq as number[], concursos: Number(d.concursos) || 0 }
    }
  } catch (e) {
    console.warn('[firestore] stats', e)
  }
  return null
}

/** Salva uma simulação (carrinho) e devolve o id para compartilhar. */
export async function saveSimulation(payload: object): Promise<string> {
  const id = crypto.randomUUID()
  lsSet(`sim:${id}`, payload)
  if (db) {
    try {
      const ref = await addDoc(collection(db, COL.simulacoes), { ...payload, deviceId: deviceId(), criadoEm: Date.now() })
      return ref.id
    } catch (e) {
      console.warn('[firestore] saveSimulation', e)
    }
  }
  return id
}
