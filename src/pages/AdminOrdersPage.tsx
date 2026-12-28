import { ACCOUNT_LABEL } from '../utils/pricing'
import type { AccountType } from '../lib/types'
import { useCallback, useEffect, useState } from 'react'
import { MessageCircle, RefreshCw } from 'lucide-react'
import AdminLayout from '../components/admin/AdminLayout'
import { supabase } from '../lib/supabase'
import { formatPrice } from '../utils/formatPrice'

type Status = 'esperando_pago' | 'pago_reportado' | 'pagado' | 'entregado' | 'cancelado'

interface OrderItem {
  id: string
  product_name: string
  platform: string | null
  account_type: string
  quantity: number
  unit_price: number
}

interface Order {
  id: string
  ref: string
  customer_name: string
  customer_email: string
  customer_phone: string
  status: Status
  total: number
  created_at: string
  order_items: OrderItem[]
}

const LABEL: Record<Status, string> = {
  esperando_pago: 'Esperando pago',
  pago_reportado: 'Cliente dice que pagó',
  pagado: 'Pago confirmado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}
const COLOR: Record<Status, string> = {
  esperando_pago: 'text-text-secondary border-white/10',
  pago_reportado: 'text-amber-300 border-amber-300/50',
  pagado: 'text-neon-cyan border-neon-cyan/50',
  entregado: 'text-neon-green border-neon-green/50',
  cancelado: 'text-text-secondary border-white/10',
}
const FILTERS: { value: Status | ''; label: string }[] = [
  { value: 'pago_reportado', label: 'Por revisar' },
  { value: 'pagado', label: 'Por entregar' },
  { value: 'entregado', label: 'Entregados' },
  { value: 'esperando_pago', label: 'Sin pagar' },
  { value: 'cancelado', label: 'Cancelados' },
  { value: '', label: 'Todos' },
]

function waLink(phone: string, text: string): string {
  return `https://wa.me/57${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState<Status | ''>('pago_reportado')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false })
      .limit(200)
    if (err) {
      setError(
        /relation|schema cache|does not exist/i.test(err.message)
          ? 'Falta ejecutar migration_pedidos_qr.sql en Supabase.'
          : err.message,
      )
    } else {
      setOrders((data ?? []) as Order[])
      setError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const t = window.setInterval(load, 60_000) // se actualiza solo cada minuto
    return () => window.clearInterval(t)
  }, [load])

  async function setStatus(o: Order, status: Status) {
    if (status === 'cancelado' && !window.confirm(`¿Cancelar el pedido ${o.ref}?`)) return
    setBusy(o.id)
    const { error: err } = await supabase.from('orders').update({ status }).eq('id', o.id)
    setBusy(null)
    if (err) setError(err.message)
    load()
  }

  const count = (s: Status | '') => (s ? orders.filter((o) => o.status === s).length : orders.length)
  const visible = orders.filter((o) => !filter || o.status === filter)
  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-2 text-xs ${active ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan' : 'border-white/10 text-text-secondary'}`
  const btn = 'rounded-lg px-3.5 py-2.5 text-xs font-semibold disabled:opacity-50'

  return (
    <AdminLayout>
      <div className="flex items-center justify-between gap-3 mb-1">
        <h1 className="font-display font-bold text-2xl">Pedidos</h1>
        <button onClick={load} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-neon-cyan">
          <RefreshCw className="w-4 h-4" /> Actualizar
        </button>
      </div>
      <p className="text-text-secondary text-sm mb-5">
        Ventas con pago por QR. Cuando el cliente avisa que pagó, te llega un correo y el pedido aparece en "Por revisar".
      </p>

      <div className="flex flex-wrap gap-2 mb-5">
        {FILTERS.map((f) => (
          <button key={f.label} className={chip(filter === f.value)} onClick={() => setFilter(f.value)}>
            {f.label} ({count(f.value)})
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-neon-magenta mb-3">{error}</p>}
      {loading && <p className="text-sm text-text-secondary">Cargando...</p>}
      {!loading && !error && visible.length === 0 && <p className="text-sm text-text-secondary">No hay pedidos en esta lista.</p>}

      <ul className="flex flex-col gap-3">
        {visible.map((o) => (
          <li key={o.id} className="bg-surface border border-white/10 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{o.customer_name}</p>
                <p className="text-xs text-text-secondary">{o.customer_phone}</p>
                <p className="text-xs text-text-secondary break-all">{o.customer_email}</p>
                <p className="text-[11px] text-text-secondary mt-0.5">
                  {o.ref} · {new Date(o.created_at).toLocaleString('es-CO')}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-display font-bold text-lg">{formatPrice(Number(o.total))}</p>
                <span className={`inline-block mt-1 rounded-full border px-2 py-0.5 text-[11px] ${COLOR[o.status]}`}>{LABEL[o.status]}</span>
              </div>
            </div>

            <ul className="text-sm border-t border-white/10 pt-2 flex flex-col gap-1">
              {o.order_items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>
                    {i.product_name}
                    <span className="text-text-secondary text-xs"> · {i.platform} · {ACCOUNT_LABEL[i.account_type as AccountType] ?? i.account_type} x{i.quantity}</span>
                  </span>
                  <span className="text-xs text-text-secondary shrink-0">{formatPrice(Number(i.unit_price) * i.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={waLink(o.customer_phone, `Hola ${o.customer_name.split(' ')[0]}, te escribimos de GAMEDIGITAL_LC por tu pedido ${o.ref}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btn} inline-flex items-center gap-1.5 border border-neon-green/60 text-neon-green`}
              >
                <MessageCircle className="w-3.5 h-3.5" /> Escribir al cliente
              </a>
              {(o.status === 'pago_reportado' || o.status === 'esperando_pago') && (
                <button disabled={busy === o.id} onClick={() => setStatus(o, 'pagado')} className={`${btn} bg-neon-cyan text-bg`}>
                  Confirmar pago recibido
                </button>
              )}
              {(o.status === 'pagado' || o.status === 'pago_reportado') && (
                <button disabled={busy === o.id} onClick={() => setStatus(o, 'entregado')} className={`${btn} bg-neon-green text-bg`}>
                  Marcar como entregado
                </button>
              )}
              {o.status !== 'cancelado' && o.status !== 'entregado' && (
                <button disabled={busy === o.id} onClick={() => setStatus(o, 'cancelado')} className={`${btn} border border-white/10 text-text-secondary hover:text-neon-magenta`}>
                  Cancelar
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </AdminLayout>
  )
}
