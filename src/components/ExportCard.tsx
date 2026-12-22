import { forwardRef } from 'react'
import type { CartLine } from '../context/AppContext'
import { imageFor } from '../data/catalog'
import { brl, pct } from '../utils/format'

interface Props {
  scenario: string
  lines: CartLine[]
  balance: number
  spent: number
  remaining: number
  monthlyLeft: number
}

/** Card compartilhável renderizado fora da tela e capturado por html-to-image. Largura fixa 720px. */
const ExportCard = forwardRef<HTMLDivElement, Props>(function ExportCard({ scenario, lines, balance, spent, remaining, monthlyLeft }, ref) {
  const sorted = [...lines].sort((a, b) => b.price * b.qty - a.price * a.qty)
  const top = sorted.slice(0, 6)
  const rest = sorted.length - top.length
  const over = remaining < 0
  return (
    <div
      ref={ref}
      style={{ width: 720, background: 'linear-gradient(160deg,#04100c 0%,#0b2218 55%,#10301f 100%)', fontFamily: 'Inter, system-ui, sans-serif' }}
      className="rounded-3xl border-2 border-gold-400/60 p-8 text-emerald-50"
    >
      <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gold-400">Mega da Virada 2027</p>
      <h2 className="mt-1 font-display text-4xl font-extrabold text-gold-300">Meu Carrinho da Mega da Virada 2027</h2>
      <p className="mt-2 inline-block rounded-full border border-gold-400/50 bg-gold-400/10 px-4 py-1 text-base font-semibold text-gold-300">{scenario}</p>

      <ul className="mt-6 grid grid-cols-2 gap-3">
        {top.map((l) => (
          <li key={l.id} className="flex items-center gap-3 rounded-2xl bg-black/30 p-2.5">
            {l.photo ? (
              <img src={imageFor(l.photo)} crossOrigin="anonymous" alt={l.name} className="h-16 w-20 shrink-0 rounded-xl object-cover" />
            ) : (
              <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-xs font-bold text-gold-300">Personalizado</div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {l.qty > 1 && <span className="text-gold-300">{l.qty}× </span>}
                {l.name}
              </p>
              <p className="text-xs text-emerald-200/70">{brl(l.price * l.qty)}</p>
            </div>
          </li>
        ))}
      </ul>
      {rest > 0 && <p className="mt-2 text-sm text-emerald-200/60">+ {rest} outro{rest > 1 ? 's' : ''} iten{rest > 1 ? 's' : ''}</p>}

      <div className="mt-6 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl bg-black/30 p-4">
          <p className="text-xs uppercase tracking-wider text-emerald-200/60">Total gasto</p>
          <p className="text-2xl font-extrabold text-gold-300">{brl(spent)}</p>
          <p className="text-xs text-emerald-200/60">{pct(balance > 0 ? (spent / balance) * 100 : 0)} de {brl(balance)}</p>
        </div>
        <div className="rounded-2xl bg-black/30 p-4">
          <p className="text-xs uppercase tracking-wider text-emerald-200/60">{over ? 'Estouro' : 'Saldo restante'}</p>
          <p className={`text-2xl font-extrabold ${over ? 'text-red-400' : 'text-emerald-300'}`}>{brl(remaining)}</p>
          <p className="text-xs text-emerald-200/60">Renda mensal restante ≈ {brl(monthlyLeft)}</p>
        </div>
      </div>
      <p className="mt-5 text-center text-xs text-emerald-200/40">Simulação fictícia • mega-da-virada-27</p>
    </div>
  )
})

export default ExportCard
