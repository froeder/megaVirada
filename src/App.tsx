import { useEffect, useState } from 'react'
import { useApp } from './context/AppContext'
import { brlCompact } from './utils/format'
import Palpites from './pages/Palpites'
import Rendimento from './pages/Rendimento'
import Gastar from './pages/Gastar'

const TABS = [
  { id: 'palpites', label: 'Palpites', short: 'Palpites' },
  { id: 'rendimento', label: 'Rendimento & Prêmio', short: 'Prêmio' },
  { id: 'gastar', label: 'Gastar o Prêmio', short: 'Gastar' },
] as const
type TabId = (typeof TABS)[number]['id']

const fromHash = (): TabId => (TABS.find((t) => `#${t.id}` === location.hash)?.id ?? 'palpites')

export default function App() {
  const [tab, setTab] = useState<TabId>(fromHash)
  const { balance, scenario, cart } = useApp()

  useEffect(() => {
    const on = () => setTab(fromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (t: TabId) => {
    location.hash = t
    setTab(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-emerald-400/15 bg-ink-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-extrabold leading-tight sm:text-2xl">
              <span className="gold-text">Mega da Virada 2027</span>
            </h1>
            <p className="hidden text-xs text-emerald-200/60 sm:block">Gerador & Simulador do Bilhão</p>
          </div>

          <nav className="hidden gap-1 md:flex" aria-label="Principal">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t.id ? 'bg-gold-400 text-ink-950' : 'text-emerald-100/80 hover:bg-emerald-400/10'}`}
              >
                {t.label}
                {t.id === 'gastar' && cart.length > 0 && <span className="ml-2 rounded-full bg-ink-950/30 px-1.5 text-xs">{cart.length}</span>}
              </button>
            ))}
          </nav>

          <button
            onClick={() => go('rendimento')}
            className="shrink-0 rounded-xl border border-gold-400/30 bg-gold-400/10 px-3 py-1.5 text-right transition hover:bg-gold-400/20"
            title={scenario}
          >
            <span className="block text-[10px] uppercase tracking-wider text-gold-300/80">Seu saldo</span>
            <span className="block text-sm font-extrabold text-gold-300 tabular-nums">{brlCompact(balance)}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8">
        {tab === 'palpites' && <Palpites />}
        {tab === 'rendimento' && <Rendimento onGoSpend={() => go('gastar')} />}
        {tab === 'gastar' && <Gastar onGoPrize={() => go('rendimento')} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-emerald-400/20 bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden" aria-label="Principal">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => go(t.id)}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-semibold ${tab === t.id ? 'text-gold-300' : 'text-emerald-100/60'}`}
          >
            <span className={`rounded-full px-3 py-0.5 text-sm font-extrabold ${tab === t.id ? 'bg-gold-400/20' : ''}`}>
              {t.id === 'palpites' ? '①' : t.id === 'rendimento' ? 'R$' : cart.length ? `(${cart.length})` : '＋'}
            </span>
            {t.short}
          </button>
        ))}
      </nav>
    </div>
  )
}
