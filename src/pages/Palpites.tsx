import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Ball, Section } from '../components/ui'
import { ALL_NUMBERS, LOCAL_STATS, rankNumbers, type StatsData } from '../data/megasenaStats'
import { gameStats, generate, MODES, type Mode } from '../lib/generator'
import { fetchRemoteStats, listGames, removeGame, saveGame, type SavedGame } from '../lib/storage'
import { pad2 } from '../utils/format'

const MAX_SESSION = 8

export default function Palpites() {
  const [stats, setStats] = useState<StatsData>(LOCAL_STATS)
  const [mode, setMode] = useState<Mode>('equilibrado')
  const [fixed, setFixed] = useState<number[]>([])
  const [games, setGames] = useState<number[][]>([])
  const [shown, setShown] = useState<number[]>([])
  const [rolling, setRolling] = useState(false)
  const [flick, setFlick] = useState<number[]>([])
  const [saved, setSaved] = useState<SavedGame[]>([])
  const [toast, setToast] = useState('')
  const [drawKey, setDrawKey] = useState(0)
  const timers = useRef<number[]>([])

  useEffect(() => {
    let alive = true
    fetchRemoteStats().then((r) => alive && r && setStats({ ...r, origem: 'firestore' }))
    listGames().then((g) => alive && setSaved(g))
    return () => {
      alive = false
      timers.current.forEach(clearTimeout)
      timers.current.forEach(clearInterval)
    }
  }, [])

  const say = (m: string) => {
    setToast(m)
    timers.current.push(window.setTimeout(() => setToast(''), 2200))
  }

  const draw = useCallback(
    (append: boolean) => {
      if (rolling) return
      setRolling(true)
      setShown([])
      const iv = window.setInterval(() => {
        setFlick(Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 60)))
      }, 70)
      timers.current.push(
        window.setTimeout(() => {
          clearInterval(iv)
          const g = generate(mode, fixed, stats.freq)
          setShown(g)
          setDrawKey((k) => k + 1)
          setGames((prev) => (append ? [g, ...prev] : [g, ...prev.slice(0, 0)]).slice(0, MAX_SESSION))
          setRolling(false)
        }, 950),
      )
    },
    [rolling, mode, fixed, stats.freq],
  )

  const toggleFixed = (n: number) =>
    setFixed((f) => (f.includes(n) ? f.filter((x) => x !== n) : f.length >= 3 ? f : [...f, n].sort((a, b) => a - b)))

  const ranking = useMemo(() => rankNumbers(stats.freq), [stats])
  const top10 = ranking.slice(0, 10)
  const maxF = top10[0].f
  const top15 = useMemo(() => new Set(ranking.slice(0, 15).map((r) => r.n)), [ranking])
  const gs = shown.length ? gameStats(shown, stats.freq) : null

  const copy = async (nums: number[]) => {
    const text = nums.map(pad2).join(' - ')
    try {
      await navigator.clipboard.writeText(text)
      say(`Copiado: ${text}`)
    } catch {
      say('Não foi possível copiar')
    }
  }

  const save = async (nums: number[]) => {
    const key = nums.join(',')
    if (saved.some((s) => s.numeros.join(',') === key)) return say('Esse jogo já está salvo')
    const g = await saveGame({ numeros: nums, modo: mode, criadoEm: Date.now() })
    setSaved((s) => [g, ...s])
    say('Jogo salvo!')
  }

  const del = async (id: string) => {
    await removeGame(id)
    setSaved((s) => s.filter((g) => g.id !== id))
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5">
        <Section title="Gerador inteligente" subtitle="Escolha o modo, trave até 3 dezenas e sorteie.">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Modo de geração">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-xl border p-3 text-left transition ${mode === m.id ? 'border-gold-400 bg-gold-400/10' : 'border-emerald-400/15 hover:bg-emerald-400/5'}`}
              >
                <span className={`block text-sm font-bold ${mode === m.id ? 'text-gold-300' : ''}`}>{m.label}</span>
                <span className="block text-xs text-emerald-100/55">{m.hint}</span>
              </button>
            ))}
          </div>

          <div className="relative mt-6 rounded-2xl border border-emerald-400/10 bg-ink-900/70 px-2 py-7 sm:py-9">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4" aria-live="polite" key={drawKey}>
              {Array.from({ length: 6 }, (_, i) => {
                if (rolling) return <Ball key={i} n={flick[i] ?? 0} size="lg" animate={false} />
                if (shown.length) return <Ball key={i} n={shown[i]} size="lg" gold={fixed.includes(shown[i])} delay={i * 110} />
                return (
                  <span key={i} className="inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-emerald-400/20 text-emerald-200/25 sm:h-16 sm:w-16">
                    ?
                  </span>
                )
              })}
            </div>
            {gs && !rolling && (
              <dl className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2 text-center">
                {[
                  ['Pares / Ímpares', `${gs.even} / ${gs.odd}`],
                  ['Soma', String(gs.sum)],
                  ['No Top 15', `${gs.inTop15} de 6`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-ink-800/80 py-2">
                    <dt className="text-[10px] uppercase tracking-wider text-emerald-200/55">{k}</dt>
                    <dd className="text-lg font-extrabold text-gold-300">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => draw(false)} disabled={rolling} className="btn-gold flex-1 py-3.5 text-base sm:flex-none sm:px-8">
              {rolling ? 'Sorteando…' : 'Sugerir 6 números'}
            </button>
            <button onClick={() => draw(true)} disabled={rolling || !shown.length} className="btn-ghost">
              Gerar +1 jogo
            </button>
            <button onClick={() => copy(shown)} disabled={!shown.length || rolling} className="btn-ghost">
              Copiar números
            </button>
            <button onClick={() => save(shown)} disabled={!shown.length || rolling} className="btn-emerald">
              Salvar jogo
            </button>
          </div>
          <p className="mt-3 h-5 text-sm text-gold-300" role="status">{toast}</p>

          {games.length > 1 && (
            <div className="mt-2">
              <p className="label mb-2">Jogos desta sessão</p>
              <ul className="space-y-2">
                {games.slice(1).map((g, i) => (
                  <li key={g.join('-') + i} className="flex flex-wrap items-center gap-2 rounded-xl bg-ink-900/60 p-2">
                    <span className="flex gap-1">{g.map((n) => <Ball key={n} n={n} size="xs" animate={false} />)}</span>
                    <span className="ml-auto flex gap-1">
                      <button className="btn-ghost px-2 py-1 text-xs" onClick={() => copy(g)}>Copiar</button>
                      <button className="btn-ghost px-2 py-1 text-xs" onClick={() => save(g)}>Salvar</button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>

        <Section
          title="Dezenas fixas"
          subtitle={`Toque em até 3 números para travá-los (${fixed.length}/3).`}
          right={fixed.length > 0 && <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setFixed([])}>Limpar</button>}
        >
          <div className="grid grid-cols-10 gap-1 sm:gap-1.5" role="group" aria-label="Volante de 01 a 60">
            {ALL_NUMBERS.map((n) => {
              const on = fixed.includes(n)
              const locked = !on && fixed.length >= 3
              return (
                <button
                  key={n}
                  onClick={() => toggleFixed(n)}
                  disabled={locked}
                  aria-pressed={on}
                  className={`aspect-square rounded-md text-[11px] font-bold tabular-nums transition sm:rounded-lg sm:text-sm ${
                    on
                      ? 'bg-gold-400 text-ink-950 shadow shadow-gold-500/40'
                      : top15.has(n)
                        ? 'bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/35'
                        : 'bg-ink-900 text-emerald-100/70 hover:bg-emerald-400/15'
                  } ${locked ? 'opacity-30' : ''}`}
                >
                  {pad2(n)}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-xs text-emerald-100/50">Fundo esverdeado = Top 15 histórico.</p>
        </Section>
      </div>

      <div className="space-y-5">
        <Section
          title="Top 10 históricas"
          subtitle={`≈ ${stats.concursos.toLocaleString('pt-BR')} concursos • ${stats.origem === 'firestore' ? 'dados do Firestore' : 'dataset embutido (aprox.)'}`}
        >
          <ol className="space-y-2">
            {top10.map(({ n, f }, i) => (
              <li key={n} className="flex items-center gap-3">
                <span className="w-4 text-right text-xs text-emerald-200/50">{i + 1}</span>
                <Ball n={n} size="sm" animate={false} gold={i === 0} />
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-gold-400 transition-all duration-700"
                    style={{ width: `${(f / maxF) * 100}%` }}
                  />
                </div>
                <span className="w-10 text-right text-xs font-semibold tabular-nums text-emerald-100/80">{f}×</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Jogos salvos" subtitle="Neste dispositivo / Firestore (jogos_salvos_mdv27)">
          {saved.length === 0 ? (
            <p className="text-sm text-emerald-100/50">Nenhum jogo salvo ainda.</p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {saved.map((g) => (
                <li key={g.id} className="flex items-center gap-2 rounded-xl bg-ink-900/60 p-2">
                  <span className="flex flex-wrap gap-1">{g.numeros.map((n) => <Ball key={n} n={n} size="xs" animate={false} />)}</span>
                  <button className="btn-ghost ml-auto px-2 py-1 text-xs" onClick={() => copy(g.numeros)} aria-label="Copiar">Copiar</button>
                  <button className="btn-ghost px-2 py-1 text-xs text-red-300" onClick={() => del(g.id)} aria-label="Excluir jogo">✕</button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  )
}
