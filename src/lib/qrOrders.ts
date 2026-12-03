import { supabase } from './supabase'
import type { CartItem } from '../hooks/useCart'

export interface QrOrder {
  ref: string
  token: string
  total: number
}

export interface QrCustomer {
  name: string
  email: string
  phone: string
}

function message(e: { message?: string } | null): string {
  const m = e?.message ?? ''
  // Los mensajes de la base de datos ya están en español y pensados para el cliente.
  if (m && !/relation|function|schema|permission|JWT|fetch|network/i.test(m)) return m
  return 'No pudimos registrar tu pedido. Revisa tu internet e intenta de nuevo, o escríbenos por WhatsApp.'
}

/** Crea el pedido. El precio lo calcula el servidor a partir del catálogo. */
export async function createQrOrder(
  items: CartItem[],
  customer: QrCustomer,
): Promise<{ order: QrOrder } | { error: string }> {
  try {
    const { data, error } = await supabase.rpc('create_qr_order', {
      p_name: customer.name,
      p_email: customer.email,
      p_phone: customer.phone,
      p_items: items.map((i) => ({
        productId: i.product.id,
        accountType: i.accountType,
        quantity: i.quantity,
      })),
    })
    if (error || !data) return { error: message(error) }
    const d = data as { ref: string; token: string; total: number | string }
    return { order: { ref: d.ref, token: d.token, total: Number(d.total) } }
  } catch {
    return { error: message(null) }
  }
}

/** El cliente avisa que ya pagó: aquí salen los correos para él y para la tienda. */
export async function reportQrPayment(order: QrOrder): Promise<string | null> {
  try {
    const { error } = await supabase.rpc('report_qr_payment', { p_ref: order.ref, p_token: order.token })
    return error ? message(error) : null
  } catch {
    return message(null)
  }
}

const KEY = 'gd_qr_pending'

export function savePending(order: QrOrder): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...order, at: Date.now() }))
  } catch {
    /* sin almacenamiento */
  }
}

/** Pedido esperando pago guardado en este celular (por si se cierra la página mientras paga en el banco). */
export function loadPending(): QrOrder | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const d = JSON.parse(raw) as QrOrder & { at: number }
    if (!d.ref || !d.token || Date.now() - d.at > 24 * 3600 * 1000) return null
    return { ref: d.ref, token: d.token, total: d.total }
  } catch {
    return null
  }
}

export function clearPending(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* sin almacenamiento */
  }
}
