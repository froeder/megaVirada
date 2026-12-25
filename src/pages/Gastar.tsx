import { useMemo, useState } from 'react'
import CartDrawer from '../components/CartDrawer'
import Photo from '../components/Photo'
import RemainingYield from '../components/RemainingYield'
import { Stepper } from '../components/ui'
import { useApp } from '../context/AppContext'
import { CATALOG, CATEGORIES, type CatalogItem } from '../data/catalog'
import { maxAffordable } from '../lib/cart'
import { brl, brlCompact, pct } from '../utils/format'

function ItemCard({ item }: { item: CatalogItem }) {
  const app = useApp()
  const [qty, setQty] = useState(1)
  const total = item.price * qty
  const missing = total - Math.max(0, app.remaining)
  const fits = qty <= maxAffordable(item.price, app.remaining)
  const blocked = !fits && app.lockOver
  return (
    <article className={`card flex flex-col overflow-hidden transition ${fits ? 'ring-1 ring-emerald-400/30' : ''}`}>
      <div className="relative">
        <Photo id={item.id} alt={item.name} className="aspect-[4/3] w-full" />
        {fits ? (
          <span className="absolute left-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white shadow">Cabe no saldo</span>
        ) : (
          <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-ink-950 shadow">Faltam {brlCompact(missing)}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-emerald-200/50">{item.category}</p>
          <h3 className="font-bold leading-snug">{item.name}</h3>
          <p className="text-lg font-extrabold text-gold-300 tabular-nums">{brl(item.price)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2">
          <Stepper size="sm" min={1} max={99} value={qty} onChange={setQty} label={`Quantidade de ${item.name}`} />
          <button
            disabled={blocked}
            onClick={() => {
              app.addToCart({ id: item.id, name: item.name, category: item.category, price: item.price, photo: item.id }, qty)
              setQty(1)
            }}
            className={`${fits ? 'btn-gold' : 'btn-ghost'} px-3 py-2 text-xs`}
          >
            {blocked ? 'Saldo insuficiente' : fits ? 'Adicionar ao carrinho' : 'Adicionar mesmo assim'}
          </button>
        </div>
      </div>
    </article>
  )
}

function CustomItem() {
  const app = useApp()
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [qty, setQty] = useState(1)
  const ok = name.trim() && Number(price) > 0
  const blocked = app.lockOver && Number(price) > 0 && qty > maxAffordable(Number(price), app.remaining)
  return (
    <form
      className="card grid gap-3 p-4 sm:grid-cols-[1fr_9rem_auto_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok || blocked) return
        app.addToCart({ id: `custom-${Date.now()}`, name: name.trim(), category: 'Personalizado', price: Number(price) }, qty)
        setName('')
        setPrice('')
        setQty(1)
      }}
    >
      <label><span className="label">Item personalizado</span><input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Quitar o financiamento" /></label>
      <label><span className="label">Preço (R$)</span><input className="input mt-1" type="number" min={0} step="any" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
      <Stepper min={1} max={99} value={qty} onChange={setQty} label="Quantidade do item personalizado" />
      <button className="btn-emerald" disabled={!ok || blocked}>{blocked ? 'Saldo insuficiente' : 'Adicionar'}</button>
    </form>
  )
}

export default function Gastar({ onGoPrize }: { onGoPrize: () => void }) {
  const app = useApp()
  const [cat, setCat] = useState<string>('Todas')
  const [q, setQ] = useState('')
  const [onlyFits, setOnlyFits] = useState(false)
  const [open, setOpen] = useState(false)

  const items = useMemo(() => {
    const s = q.trim().toLowerCase()
    return CATALOG.filter((i) => (cat === 'Todas' || i.category === cat) && (!s || i.name.toLowerCase().includes(s)) && (!onlyFits || i.price <= app.remaining)).sort((a, b) => a.price - b.price)
  }, [cat, q, onlyFits, app.remaining])

  const over = app.remaining < 0
  const count = app.cart.reduce((s, l) => s + l.qty, 0)
  const small = app.balance < 500_000

  return (
    <div className="space-y-5">
      <div className="sticky top-[60px] z-20 -mx-4 border-b border-gold-400/20 bg-ink-950/95 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-gold-400/15 px-3 py-1 text-sm font-bold text-gold-300">{app.scenario}</span>
            <button className="text-xs text-emerald-200/60 underline-offset-2 hover:underline" onClick={onGoPrize}>alterar</button>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-100/60">
            <span>Pessoas</span>
            <Stepper size="sm" value={app.people} onChange={app.setPeople} label="Número de pessoas" />
          </div>
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4">
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-emerald-200/50">{over ? 'Estouro' : 'Saldo restante'}</dt>
            <dd className={`text-base font-extrabold tabular-nums sm:text-lg ${over ? 'text-red-400' : 'text-emerald-300'}`}>{brl(app.remaining)}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-emerald-200/50">Total gasto</dt>
            <dd className="text-base font-extrabold tabular-nums sm:text-lg">{brl(app.spent)}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-emerald-200/50">% do prêmio usado</dt>
            <dd className="text-base font-extrabold tabular-nums sm:text-lg">{pct(app.usedPct)}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-emerald-200/50">Impacto na renda/mês</dt>
            <dd className="text-base font-extrabold tabular-nums text-amber-300 sm:text-lg">−{brl(app.monthlyLost)}</dd>
          </div>
        </dl>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-800">
          <div className={`h-full rounded-full transition-all ${over ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-500 to-gold-400'}`} style={{ width: `${Math.min(100, app.usedPct)}%` }} />
        </div>
      </div>

      <RemainingYield />

      {small && (
        <div className="rounded-2xl border border-gold-400/30 bg-gold-400/10 p-3 text-sm text-gold-200">
          Saldo de <strong>{brl(app.balance)}</strong>: mostrando em destaque o que cabe no seu bolso. Itens além do saldo ganham o aviso “Faltam …”.
          <button className="ml-2 underline" onClick={() => setOnlyFits(true)}>Mostrar só o que cabe</button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" placeholder="Buscar item…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar item" />
        <div className="flex flex-wrap gap-1.5">
          {['Todas', ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${cat === c ? 'border-gold-400 bg-gold-400 text-ink-950' : 'border-emerald-400/20 hover:bg-emerald-400/10'}`}>
              {c}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} /> Só o que cabe</label>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={app.lockOver} onChange={(e) => app.setLockOver(e.target.checked)} /> Travar compras acima do saldo</label>
      </div>

      <CustomItem />

      {items.length === 0 ? (
        <p className="py-10 text-center text-emerald-100/50">Nenhum item encontrado.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((i) => <ItemCard key={i.id} item={i} />)}
        </div>
      )}

      <button onClick={() => setOpen(true)} className="btn-gold fixed bottom-20 right-4 z-40 px-5 py-3 shadow-xl md:bottom-6">
        Carrinho{count > 0 && <span className="rounded-full bg-ink-950/30 px-2 text-xs">{count}</span>}
      </button>
      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
