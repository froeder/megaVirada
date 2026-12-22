import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'

/** Todas as coleções deste app usam o sufixo _mdv27 (Firestore do projeto `frojho` é compartilhado). */
export const COL = {
  jogos: 'jogos_salvos_mdv27',
  estatisticas: 'estatisticas_megasena_mdv27',
  simulacoes: 'simulacoes_mdv27',
  catalogo: 'itens_catalogo_mdv27',
} as const

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

export const firebaseEnabled = Boolean(config.apiKey && config.projectId && config.appId)

let app: FirebaseApp | null = null
export let db: Firestore | null = null

if (firebaseEnabled) {
  try {
    app = initializeApp(config)
    db = getFirestore(app)
  } catch (e) {
    console.warn('[firebase] falha ao iniciar, usando localStorage', e)
    db = null
  }
}

export const firestoreReady = () => db !== null && app !== null
