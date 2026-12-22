# Mega da Virada 2027 — Gerador & Simulador do Bilhão

React + Vite + Tailwind + Firebase (Hosting/Firestore). Projeto Firebase `frojho`, site `mega-da-virada-27`.

## Rodar localmente

```bash
npm install
cp .env.example .env     # opcional: preencha VITE_FIREBASE_* (sem isso, usa localStorage)
npm run dev
```

## Fotos do catálogo

As fotos reais ficam em `public/images/catalog/<id>.jpg` (já baixadas da Wikimedia Commons; créditos em `credits.json`).
Para rebaixar/trocar: `npm run images -- --force` ou `npm run images -- rolex iphone`.
Para usar uma foto sua, basta sobrescrever `public/images/catalog/<id>.jpg`.
Edite `src/data/catalog.json` (preços, itens, `queries`/`categories` de busca).

## Firestore (compartilhado — só coleções `*_mdv27`)

`jogos_salvos_mdv27`, `estatisticas_megasena_mdv27` (doc `atual`: `{ freq: number[60], concursos }`), `simulacoes_mdv27`, `itens_catalogo_mdv27`.
`firestore.rules` **não** é implantado por este projeto: mescle as regras das coleções `*_mdv27` nas regras existentes do `frojho`.

## Deploy (somente este site)

```bash
npm run build
firebase target:apply hosting mega-da-virada-27 mega-da-virada-27   # só se o .firebaserc não estiver aplicado
firebase deploy --only hosting:mega-da-virada-27
```
