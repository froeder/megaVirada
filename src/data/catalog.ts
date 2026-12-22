import raw from './catalog.json'

export interface CatalogItem {
  id: string
  name: string
  category: string
  price: number
  accessible?: boolean
  queries: string[]
}

export const CATALOG = raw as CatalogItem[]
export const CATEGORIES = Array.from(new Set(CATALOG.map((i) => i.category)))
export const imageFor = (id: string) => `/images/catalog/${id}.jpg`
