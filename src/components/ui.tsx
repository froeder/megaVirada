import type { ReactNode } from 'react'
import { pad2 } from '../utils/format'

export function Ball({
  n,
  gold,
  size = 'md',
  delay = 0,
  animate = true,
}: {
  n: number | string
  gold?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
  delay?: number
  animate?: boolean
}) {
  const dim = { xs: 'h-7 w-7 text-[11px]', sm: 'h-9 w-9 text-sm', md: 'h-12 w-12 text-lg', lg: 'h-14 w-14 text-xl sm:h-16 sm:w-16 sm:text-2xl' }[size]
  return (
    <span
      className={`${gold ? 'ball-gold' : 'ball text-white'} ${dim} ${animate ? 'animate-pop' : ''} inline-flex shrink-0 select-none items-center justify-center rounded-full font-extrabold tabular-nums`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {typeof n === 'number' ? pad2(n) : n}
    </span>
  )
}

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 100,
  size = 'md',
  label,
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  size?: 'sm' | 'md'
  label?: string
}) {
  const b = `${size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'} rounded-lg border border-emerald-400/25 text-lg font-bold leading-none hover:bg-emerald-400/10 active:scale-90 transition disabled:opacity-30`
  return (
    <div className="inline-flex items-center gap-1.5" role="group" aria-label={label}>
      <button type="button" className={b} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Diminuir">
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Math.round(Number(e.target.value)) || min)))}
        className={`${size === 'sm' ? 'h-8 w-12 text-sm' : 'h-10 w-16'} rounded-lg border border-emerald-400/20 bg-ink-900 text-center font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-gold-400/60`}
        aria-label={label}
      />
      <button type="button" className={b} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Aumentar">
        +
      </button>
    </div>
  )
}

export function Section({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-4 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-gold-300 sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-emerald-100/60">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  )
}
