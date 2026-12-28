import type { AccountType, Product } from '../lib/types'

export const ACCOUNT_LABEL: Record<AccountType, string> = {
  principal: 'Cuenta principal',
  secundaria: 'Cuenta secundaria',
  offline: 'Cuenta offline',
  key: 'Key',
  online: 'Cuenta online',
}

export interface AccountOption {
  type: AccountType
  price: number
  label: string
}

/** Opciones de compra del juego: PC = offline / key / online; consolas = secundaria (si hay) y principal. */
export function accountOptions(product: Product): AccountOption[] {
  const opt = (type: AccountType, price?: number): AccountOption[] =>
    price ? [{ type, price, label: ACCOUNT_LABEL[type] }] : []
  if (product.platform === 'PC') {
    return [
      ...opt('offline', product.priceOffline),
      ...opt('key', product.priceKey),
      ...opt('online', product.priceOnline),
    ]
  }
  return [...opt('secundaria', product.priceSecondary), ...opt('principal', product.price)]
}

/** Precio de una unidad según la opción elegida. */
export function unitPriceFor(product: Product, type: AccountType): number {
  return accountOptions(product).find((o) => o.type === type)?.price ?? product.price
}

// Precio más económico del juego (estrategia: mostrar primero lo más barato).
// `isSecondary` es true cuando hay varias opciones y la más barata no es la única ("Desde").
export function lowestPrice(product: Product): {
  price: number
  accountType: AccountType
  isSecondary: boolean
} {
  const options = accountOptions(product)
  if (product.platform === 'PC') {
    if (options.length === 0) return { price: product.price, accountType: 'offline', isSecondary: false }
    const best = options.reduce((a, b) => (b.price < a.price ? b : a))
    return { price: best.price, accountType: best.type, isSecondary: options.some((o) => o.price > best.price) }
  }
  if (product.priceSecondary && product.priceSecondary < product.price) {
    return { price: product.priceSecondary, accountType: 'secundaria', isSecondary: true }
  }
  return { price: product.price, accountType: 'principal', isSecondary: false }
}
