export type Platform = 'PS4' | 'PS5' | 'Nintendo' | 'Switch2' | 'PC'
// Consolas: principal / secundaria. Juegos de PC: offline / key / online.
export type AccountType = 'principal' | 'secundaria' | 'offline' | 'key' | 'online'

export interface Product {
  id: string
  name: string
  slug: string
  platform: Platform
  categories: string[]
  description: string
  imageUrl: string
  price: number
  oldPrice?: number
  discount?: number
  priceSecondary?: number
  // Solo juegos de PC: cada opción es opcional; `price` guarda la más económica.
  priceOffline?: number
  priceKey?: number
  priceOnline?: number
  position: number
  featured: boolean
  available: boolean
}
