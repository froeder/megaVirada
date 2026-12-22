import { useMemo, useState } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Section, Stepper } from '../components/ui'
import { TIERS, useApp } from '../context/AppContext'
import { daysUntilBroke, products, projection, yields, type Rates } from '../lib/finance'
import { brl, brlCompact, formatDuration, pct } from '../utils/format'

const COLORS: Record<string, string> = { poupanca: '#38bdf8', cdi: '#e8c658', lci: '#34d399', fii: '#c084fc' }

function MoneyInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <div className="flex items-center rounded-xl border border-emerald-400/20 bg-ink-900 focus-within:ring-2 focus-within:ring-gold-400/60">
        <span className="pl-3 text-sm text-emerald-200/60">R$</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full bg-transparent px-2 py-2 text-sm font-semibold tabular-nums focus:outline-none"
        />
      </div>
    </label>
  )
}

function RateField({ label, value, onChange, step = 0.1 }: { label: string; value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="number" step={step} min={0} value={value} onChange={(e) => onChange(Number(e.target.value))} className="input mt-1" />
    </label>
  )
}

export default function Rendimento({ onGoSpend }: { onGoSpend: () => void }) {
  const app = useApp()
  const { tier, values, people, reservePct, rates, balance, share } = app
  const [showRates, setShowRates] = useState(false)
  const [perDay, setPerDay] = useState(5000)
  const [months, setMonths] = useState(12)
  const src = app.ratesSource

  const prods = useMemo(() => products(rates), [rates])
  const ys = useMemo(() => prods.map((p) => ({ p, y: yields(balance, p.annual) })), [prods, balance])
  const chart = useMemo(() => projection(balance, rates, months), [balance, rates, months])
  const tableRows = useMemo(() => chart.filter((r) => r.mes > 0 && (months <= 12 || r.mes % (months <= 36 ? 6 : 12) === 0 || r.mes === months)), [chart, months])
  const cdi = prods.find((p) => p.key === 'cdi')!
  const perMin = yields(balance, cdi.annual).minute
  const sliderMax = Math.max(1000, Math.min(500_000, Math.round(balance / 365 / 100) * 100 || 1000))
  const days = daysUntilBroke(balance, perDay, cdi.annual)
  const setRate = (k: keyof Rates) => (n: number) => app.setRates({ ...rates, [k]: n })

  return (
    <div className="space-y-5">
      <Section title="1. Escolha a faixa de premiação" subtitle="Valores são estimativas e variam com a arrecadação e o número de ganhadores. Edite à vontade.">
        <div className="grid gap-3 md:grid-cols-3">
          {TIERS.map((t) => {
            const active = tier === t.id
            return (
              <div
                key={t.id}
                className={`rounded-2xl border p-4 transition ${active ? 'border-gold-400 bg-gold-400/10 shadow-lg shadow-gold-500/10' : 'border-emerald-400/15 bg-ink-900/50'}`}
              >
                <button onClick={() => app.setTier(t.id)} className="w-full text-left" aria-pressed={active}>
                  <span className="flex items-center justify-between">
                    <span className={`font-display text-xl font-bold ${active ? 'text-gold-300' : ''}`}>{t.label}</span>
                    <span className="text-xs text-emerald-200/60">{t.hits}</span>
                  </span>
                  <span className="mt-1 block text-lg font-extrabold tabular-nums">{brlCompact(values[t.id])}</span>
                  <span className="block text-[11px] text-emerald-100/50">
                    {t.id === 'sena' ? 'Estimativa da Mega da Virada' : '~ média por aposta ganhadora (estimativa variável)'}
                  </span>
                </button>
                <div className="mt-3">
                  <MoneyInput
                    label={`Valor da ${t.label}`}
                    value={values[t.id]}
                    onChange={(n) => {
                      app.setValue(t.id, n)
                      app.setTier(t.id)
                    }}
                  />
                  <button className="mt-1 text-[11px] text-emerald-200/50 underline-offset-2 hover:underline" onClick={() => app.setValue(t.id, t.defaultValue)}>
                    restaurar padrão
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </Section>

      <Section title="2. Divida com o bolão" subtitle="Quanto sobra para você depois do rateio?">
        <div className="grid gap-5 md:grid-cols-[auto_1fr] md:items-center">
          <div className="space-y-4">
            <div>
              <p className="label mb-1.5">Ganhadores / cotas</p>
              <Stepper value={people} onChange={app.setPeople} label="Número de pessoas" />
              <p className="mt-1.5 text-xs text-emerald-100/55">{people === 1 ? 'Ganhou sozinho' : `Dividido entre ${people} pessoas`}</p>
            </div>
            <div>
              <p className="label mb-1.5">Reserva família / doações: {reservePct}%</p>
              <input type="range" min={0} max={50} step={1} value={reservePct} onChange={(e) => app.setReservePct(Number(e.target.value))} className="w-full" aria-label="Porcentagem reservada" />
            </div>
          </div>
          <div className="rounded-2xl border border-gold-400/30 bg-gradient-to-br from-gold-400/15 to-emerald-500/10 p-5 text-center">
            <p className="label">Seu saldo final</p>
            <p className="font-display text-3xl font-extrabold text-gold-300 tabular-nums sm:text-5xl">{brl(balance)}</p>
            <p className="mt-1 text-xs text-emerald-100/60">
              {brl(values[tier])} ÷ {people}
              {reservePct > 0 && ` − ${reservePct}% reserva (${brl(share - balance)})`}
            </p>
            <button onClick={onGoSpend} className="btn-gold mt-4">Gastar esse dinheiro →</button>
          </div>
        </div>
      </Section>

      <Section
        title="3. Quanto seu dinheiro rende (líquido, aprox.)"
        subtitle="Simulação educativa, não é recomendação de investimento."
        right={<button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setShowRates((s) => !s)}>{showRates ? 'Fechar taxas' : 'Ajustar taxas'}</button>}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/15 bg-ink-900/50 px-3 py-2 text-xs text-emerald-100/70">
          {src.status === 'loading' && <span>Buscando taxas oficiais do Banco Central…</span>}
          {src.status === 'error' && <span className="text-amber-300">Não foi possível consultar o Banco Central — usando taxas locais.</span>}
          {src.status === 'ok' && src.data && (
            <span>
              <strong className="text-emerald-300">Fonte: Banco Central (SGS)</strong> em {src.data.data} — CDI {src.data.cdiAA}% a.a. (série 4389) • Poupança {src.data.poupancaMes}% a.m. ≈ {src.data.poupancaAA}% a.a. (série 195)
              {app.ratesManual && <em className="ml-1 text-amber-300">(você ajustou as taxas manualmente)</em>}
            </span>
          )}
          <button className="btn-ghost ml-auto px-2 py-1 text-xs" onClick={app.applyOfficial}>Usar taxas oficiais</button>
        </div>
        <p className="mb-4 text-[11px] text-emerald-100/45">
          IR do CDI pela tabela regressiva (22,5% até 180 dias → 15% acima de 720 dias; padrão 15%). LCI/LCA e FIIs: isentos para pessoa física. % do CDI das LCIs e dividend yield dos FIIs são <strong>estimativas de mercado</strong> (sem fonte oficial única) — ajuste em “Ajustar taxas”.
        </p>
        {showRates && (
          <div className="mb-5 grid grid-cols-2 gap-3 rounded-2xl bg-ink-900/60 p-4 md:grid-cols-5">
            <RateField label="Poupança % a.a." value={rates.poupancaAA} onChange={setRate('poupancaAA')} />
            <RateField label="CDI % a.a." value={rates.cdiAA} onChange={setRate('cdiAA')} />
            <RateField label="IR sobre CDI %" value={rates.irPct} onChange={setRate('irPct')} step={0.5} />
            <RateField label="LCI/LCA % do CDI" value={rates.lciPctCdi} onChange={setRate('lciPctCdi')} step={1} />
            <RateField label="FIIs % a.m." value={rates.fiiMes} onChange={setRate('fiiMes')} step={0.05} />
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ys.map(({ p, y }) => (
            <article key={p.key} className="rounded-2xl border border-emerald-400/15 bg-ink-900/60 p-4" style={{ borderTopColor: COLORS[p.key], borderTopWidth: 3 }}>
              <h3 className="font-bold">{p.label}</h3>
              <p className="text-[11px] text-emerald-100/50">{p.detail}</p>
              <p className="mt-1 text-xs text-gold-300">{pct(p.annual * 100, 2)} a.a. líquido</p>
              <dl className="mt-3 space-y-1.5 text-sm">
                {([['Ano', y.year], ['Mês', y.month], ['Dia', y.day], ['Hora', y.hour]] as const).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <dt className="text-emerald-100/60">{k}</dt>
                    <dd className="font-bold tabular-nums">{brl(v)}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Poder de compra por minuto" subtitle="Rendimento líquido no CDI, enquanto você lê.">
          <p className="font-display text-3xl font-extrabold text-gold-300 tabular-nums">{brl(perMin)}</p>
          <p className="text-sm text-emerald-100/60">a cada minuto, sem mexer em nada.</p>
          <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
            {[['5 min', perMin * 5], ['1 hora', perMin * 60], ['1 dia', perMin * 1440]].map(([k, v]) => (
              <li key={k as string} className="rounded-xl bg-ink-900/70 py-2">
                <span className="block text-emerald-100/50">{k}</span>
                <span className="font-bold tabular-nums">{brlCompact(v as number)}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Quanto tempo dura?" subtitle="Gastando por dia, com o saldo rendendo no CDI líquido.">
          <p className="text-2xl font-extrabold text-gold-300">{formatDuration(days)}</p>
          {!Number.isFinite(days) && <p className="text-xs text-emerald-100/60">O rendimento diário cobre o gasto — o saldo nunca acaba.</p>}
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-emerald-100/60">Gasto por dia</span>
            <span className="font-bold tabular-nums">{brl(perDay)}</span>
          </div>
          <input type="range" min={0} max={sliderMax} step={sliderMax > 20000 ? 500 : 10} value={Math.min(perDay, sliderMax)} onChange={(e) => setPerDay(Number(e.target.value))} className="mt-2 w-full" aria-label="Gasto diário" />
        </Section>
      </div>

      <Section
        title={`Evolução do patrimônio em ${months} meses`}
        subtitle="Mês a mês, sem retiradas, reinvestindo o rendimento líquido."
        right={
          <div className="flex flex-wrap justify-end gap-1" role="group" aria-label="Horizonte em meses">
            {[12, 24, 36, 60, 120].map((m) => (
              <button key={m} onClick={() => setMonths(m)} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${months === m ? 'border-gold-400 bg-gold-400 text-ink-950' : 'border-emerald-400/20 hover:bg-emerald-400/10'}`}>
                {m}m
              </button>
            ))}
          </div>
        }
      >
        <div className="h-72 w-full sm:h-80">
          <ResponsiveContainer>
            <LineChart data={chart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(110,231,183,.1)" />
              <XAxis dataKey="mes" tickFormatter={(m) => `${m}m`} stroke="#6b8f7e" fontSize={12} />
              <YAxis tickFormatter={(v) => brlCompact(v)} stroke="#6b8f7e" fontSize={11} width={78} domain={['dataMin', 'dataMax']} />
              <Tooltip
                formatter={(v: number, k: string) => [brl(v), prods.find((p) => p.key === k)?.label ?? k]}
                labelFormatter={(m) => `Mês ${m}`}
                contentStyle={{ background: '#07180f', border: '1px solid rgba(110,231,183,.3)', borderRadius: 12 }}
              />
              <Legend formatter={(k) => prods.find((p) => p.key === k)?.label ?? k} />
              {prods.map((p) => (
                <Line key={p.key} type="monotone" dataKey={p.key} stroke={COLORS[p.key]} strokeWidth={2.5} dot={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm tabular-nums">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-emerald-200/55">
                <th className="py-1.5 pr-2">Mês</th>
                {prods.map((p) => <th key={p.key} className="py-1.5 pr-2" style={{ color: COLORS[p.key] }}>{p.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((r) => (
                <tr key={r.mes} className="border-t border-emerald-400/10">
                  <td className="py-1.5 pr-2 font-bold">{r.mes}</td>
                  {prods.map((p) => <td key={p.key} className="py-1.5 pr-2">{brl(r[p.key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  )
}
