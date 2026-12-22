// Baixa uma foto real (Wikimedia Commons, licença livre) por item do catálogo
// para public/images/catalog/<id>.jpg e grava os créditos em public/images/catalog/credits.json.
// Uso: npm run images           (pula arquivos já existentes)
//      npm run images -- --force (rebaixa tudo)
//      npm run images -- iphone rolex (só esses ids)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'))
const outDir = join(root, 'public/images/catalog')
const creditsFile = join(outDir, 'credits.json')
mkdirSync(outDir, { recursive: true })

const args = process.argv.slice(2)
const force = args.includes('--force')
const only = args.filter((a) => !a.startsWith('--'))
const credits = existsSync(creditsFile) ? JSON.parse(readFileSync(creditsFile, 'utf8')) : {}
const UA = 'MegaViradaCatalogFetcher/1.0 (educational demo project)'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function getJson(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.json()
    if (res.status === 429 || res.status >= 500) { await sleep(8000 * (i + 1)); continue }
    throw new Error(`HTTP ${res.status}`)
  }
  throw new Error('muitas tentativas')
}

async function search(query) {
  const p = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6',
    gsrsearch: `${query} filetype:bitmap`, gsrlimit: '15', prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1000',
  })
  const data = await getJson(`https://commons.wikimedia.org/w/api.php?${p}`)
  const pages = Object.values(data.query?.pages ?? {}).sort((a, b) => a.index - b.index)
  return pages
    .map((pg) => ({ title: pg.title, info: pg.imageinfo?.[0] }))
    .filter(({ info }) => info && info.mime === 'image/jpeg' && info.width >= 1000 && info.height >= 600 && info.thumburl)
    .filter(({ title }) => !/logo|diagram|map|\bsvg\b|screenshot|poster|crash|accident|wreck|boxes|stadium|ruin|teardown|abandoned|painting|museum|oil on|floorplan|plan\b|drawing|illustration|engraving|economy|\b1[0-9]{3}\b/i.test(title))
    .filter(({ title }) => {
      // exige que o título contenha a maioria das palavras da busca (evita fotos fora do tema)
      const toks = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 1 || /\d/.test(t))
      const t = title.toLowerCase()
      return toks.filter((k) => t.includes(k)).length >= Math.ceil(toks.length * 0.7)
    })
}

const BAD = /logo|diagram|\bmap\b|\bsvg\b|screenshot|poster|crash|accident|wreck|ruin|teardown|abandoned|painting|museum|drawing|illustration|engraving|interior|floorplan/i

/** Fotos de uma categoria da Commons (mais precisas que a busca textual). */
async function fromCategory(cat) {
  const p = new URLSearchParams({
    action: 'query', format: 'json', generator: 'categorymembers', gcmtitle: `Category:${cat}`,
    gcmtype: 'file', gcmlimit: '40', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1000',
  })
  const data = await getJson(`https://commons.wikimedia.org/w/api.php?${p}`)
  return Object.values(data.query?.pages ?? {})
    .map((pg) => ({ title: pg.title, info: pg.imageinfo?.[0] }))
    .filter(({ title, info }) => info && info.mime === 'image/jpeg' && info.width >= 1200 && info.width > info.height * 1.2 && info.thumburl && !BAD.test(title))
}

async function download(url, file) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) { writeFileSync(file, Buffer.from(await res.arrayBuffer())); return }
    if (res.status === 429) { await sleep(3000 * (i + 1)); continue }
    throw new Error(`download HTTP ${res.status}`)
  }
  throw new Error('download falhou')
}

const failed = []
for (const item of catalog) {
  if (only.length && !only.includes(item.id)) continue
  const file = join(outDir, `${item.id}.jpg`)
  if (existsSync(file) && !force && !only.length) { console.log(`= ${item.id} (já existe)`); continue }
  let done = false
  const sources = [...(item.categories ?? []).map((c) => ({ cat: c })), ...item.queries.map((q) => ({ q }))]
  for (const src of sources) {
    const q = src.cat ?? src.q
    try {
      const results = src.cat ? await fromCategory(src.cat) : await search(src.q)
      if (!results.length) continue
      const { title, info } = results[0]
      await download(info.thumburl, file)
      const meta = info.extmetadata ?? {}
      credits[item.id] = {
        file: title, source: info.descriptionurl,
        author: (meta.Artist?.value ?? '').replace(/<[^>]+>/g, '').trim(),
        license: meta.LicenseShortName?.value ?? '',
      }
      console.log(`✔ ${item.id} <- ${title}`)
      done = true
      break
    } catch (e) { console.warn(`  ! ${item.id} "${q}": ${e.message}`) }
    await sleep(1500)
  }
  if (!done) { failed.push(item.id); console.log(`✘ ${item.id}`) }
  await sleep(2000)
}
writeFileSync(creditsFile, JSON.stringify(credits, null, 2))
if (failed.length) console.log(`\nSem foto: ${failed.join(', ')} — coloque manualmente em public/images/catalog/<id>.jpg`)
