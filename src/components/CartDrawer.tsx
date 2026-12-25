import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { useApp } from '../context/AppContext'
import { maxAffordable } from '../lib/cart'
import { saveSimulation } from '../lib/storage'
import { brl, pct } from '../utils/format'
import ExportCard from './ExportCard'
import Photo from './Photo'
import RemainingYield from './RemainingYield'
import { Stepper } from './ui'

async function render<T>(fn: (opts: object) => Promise<T>): Promise<T> {
  const base = { pixelRatio: 2, cacheBust: true, backgroundColor: '#04100c' }
  try {
    return await fn(base)
  } catch {
    // fontes web remotas podem falhar por CORS: tenta de novo sem embutir fontes
    return await fn({ ...base, skipFonts: true })
  }
}

const FILE_NAME = 'meu-carrinho-mega-da-virada-2027.png'

/**
 * Converte o PNG já gerado em arquivo sem nenhum `await`: navigator.share e a área de transferência
 * só funcionam logo após o toque, e renderizar o card de novo (ou usar fetch) pode estourar esse prazo.
 */
function dataUrlToFile(url: string): File {
  const bin = atob(url.slice(url.indexOf(',') + 1))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new File([bytes], FILE_NAME, { type: 'image/png' })
}

export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp()
  const cardRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [msg, setMsg] = useState('')

  const flash = (m: string) => {
    setMsg(m)
    setTimeout(() => setMsg(''), 2500)
  }

  const makePng = async () => {
    if (!cardRef.current) return null
    setBusy(true)
    try {
      const url = await render((o) => toPng(cardRef.current!, o))
      setPreview(url)
      return url
    } catch (e) {
      console.error(e)
      flash('Falha ao gerar a imagem')
      return null
    } finally {
      setBusy(false)
    }
  }

  const download = (url: string) => {
    const a = document.createElement('a')
    a.href = url
    a.download = FILE_NAME
    a.click()
  }

  const share = async (url: string) => {
    try {
      const file = dataUrlToFile(url)
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Meu Carrinho da Mega da Virada 2027' })
      } else if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
        flash('Imagem copiada!')
      } else flash('Compartilhar não suportado — use Baixar')
    } catch (e) {
      // fechar a folha de compartilhamento não é erro
      if (e instanceof DOMException && e.name === 'AbortError') return
      console.error(e)
      flash('Não foi possível compartilhar — use Baixar')
    }
  }

  const saveSim = async () => {
    const id = await saveSimulation({ cenario: app.scenario, saldo: app.balance, gasto: app.spent, itens: app.cart })
    flash(`Simulação salva (${id.slice(0, 8)})`)
  }

  if (!open) return null
  const over = app.remaining < 0

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carrinho">
      <button className="absolute inset-0 bg-black/70" onClick={onClose} aria-label="Fechar carrinho" />
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-gold-400/30 bg-ink-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-emerald-400/15 p-4">
          <div>
            <h2 className="font-display text-xl font-bold text-gold-300">Seu carrinho</h2>
            <p className="text-xs text-emerald-100/60">{app.scenario}</p>
          </div>
          <button className="btn-ghost px-3 py-1.5" onClick={onClose}>Fechar</button>
        </div>

        <ul className="flex-1 space-y-2 overflow-y-auto p-4">
          {app.cart.length === 0 && <li className="py-10 text-center text-sm text-emerald-100/50">Carrinho vazio. Adicione itens do catálogo.</li>}
          {app.cart.map((l) => (
            <li key={l.id} className="flex gap-3 rounded-xl bg-ink-800 p-2">
              <Photo id={l.photo} alt={l.name} className="h-16 w-20 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{l.name}</p>
                <p className="text-xs text-emerald-100/60">{brl(l.price)} un.</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <Stepper size="sm" min={1} max={app.lockOver ? Math.min(99, l.qty + maxAffordable(l.price, app.remaining)) : 99} value={l.qty} onChange={(q) => app.setQty(l.id, q)} label={`Quantidade de ${l.name}`} />
                  <span className="text-sm font-extrabold tabular-nums text-gold-300">{brl(l.price * l.qty)}</span>
                </div>
              </div>
              <button className="self-start px-1 text-red-300 hover:text-red-200" onClick={() => app.removeLine(l.id)} aria-label={`Remover ${l.name}`}>✕</button>
            </li>
          ))}
        </ul>

        <div className="space-y-3 border-t border-emerald-400/15 p-4">
          <RemainingYield compact />
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-emerald-100/60">Subtotal</dt><dd className="font-bold tabular-nums">{brl(app.spent)}</dd></div>
            <div className="flex justify-between"><dt className="text-emerald-100/60">{over ? 'Faltam' : 'Saldo restante'}</dt><dd className={`font-bold tabular-nums ${over ? 'text-red-400' : 'text-emerald-300'}`}>{brl(Math.abs(app.remaining))}</dd></div>
            <div className="flex justify-between"><dt className="text-emerald-100/60">% do prêmio</dt><dd className="font-bold tabular-nums">{pct(app.usedPct)}</dd></div>
          </dl>
          <p className="h-4 text-xs text-gold-300" role="status">{msg}</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-gold col-span-2" disabled={!app.cart.length || busy} onClick={makePng}>
              {busy ? 'Gerando…' : 'Exportar como imagem (Print)'}
            </button>
            <button className="btn-ghost" disabled={!app.cart.length} onClick={saveSim}>Salvar simulação</button>
            <button className="btn-ghost text-red-300" disabled={!app.cart.length} onClick={() => confirm('Limpar o carrinho?') && app.clearCart()}>Limpar</button>
          </div>
        </div>

        {/* card renderizado fora da tela só para a captura */}
        <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
          <ExportCard ref={cardRef} scenario={app.scenario} lines={app.cart} balance={app.balance} spent={app.spent} remaining={app.remaining} monthlyLeft={app.monthlyLeft} />
        </div>
      </aside>

      {preview && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center gap-3 overflow-y-auto bg-black/90 p-4">
          <img src={preview} alt="Pré-visualização do carrinho" className="max-h-[70vh] w-auto max-w-full rounded-2xl border border-gold-400/40" />
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn-gold" onClick={() => download(preview)}>Baixar .png</button>
            <button className="btn-emerald" onClick={() => share(preview)}>Compartilhar / copiar</button>
            <button className="btn-ghost" onClick={() => setPreview(null)}>Voltar</button>
          </div>
          <p className="text-xs text-gold-300" role="status">{msg}</p>
        </div>
      )}
    </div>
  )
}
