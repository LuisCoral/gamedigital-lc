import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, CheckCircle2, Copy, Loader2, MessageCircle, QrCode, X } from 'lucide-react'
import { STORE_CONFIG } from '../config/store'
import { type CartItem, getUnitPrice } from '../hooks/useCart'
import { formatPrice } from '../utils/formatPrice'
import { ACCOUNT_LABEL } from '../utils/pricing'
import { buildWhatsAppLink } from '../utils/whatsapp'
import {
  clearPending,
  createQrOrder,
  loadPending,
  reportQrPayment,
  savePending,
  type QrOrder,
} from '../lib/qrOrders'

interface Props {
  items: CartItem[]
  onClose: () => void
  /** Se llama cuando el pedido quedó enviado: vacía el carrito. */
  onDone: () => void
}

const inputCls =
  'w-full bg-bg border border-white/10 rounded-lg px-3 py-3 text-base sm:text-sm focus:outline-none focus:border-neon-cyan/60'

/** Copia al portapapeles; si el navegador no deja (iPhone viejo, página sin https), usa el método antiguo. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
      document.body.appendChild(ta)
      ta.select()
      ta.setSelectionRange(0, text.length)
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

/** Botón grande con texto: el cliente copia la llave y la pega en su app del banco. */
function CopyKeyButton({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  return (
    <button
      type="button"
      onClick={async () => {
        setState((await copyText(text)) ? 'ok' : 'fail')
        setTimeout(() => setState('idle'), 2200)
      }}
      className="w-full flex items-center justify-center gap-2 rounded-full border border-neon-cyan/60 bg-neon-cyan/10 py-3 text-base sm:text-sm font-semibold text-neon-cyan hover:bg-neon-cyan/20 transition"
    >
      {state === 'ok' ? <Check className="w-4 h-4 text-neon-green" /> : <Copy className="w-4 h-4" />}
      {state === 'ok' ? '¡Llave copiada! Ya puedes pegarla' : state === 'fail' ? 'No se pudo copiar: mantén presionada la llave' : 'Copiar llave'}
    </button>
  )
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        }
      }}
      className="p-2.5 -m-1 text-text-secondary hover:text-neon-cyan shrink-0"
    >
      {done ? <Check className="w-4 h-4 text-neon-green" /> : <Copy className="w-4 h-4" />}
    </button>
  )
}

export default function QrCheckout({ items, onClose, onDone }: Props) {
  const cfg = STORE_CONFIG.qrPayment
  const pending = loadPending()
  const [step, setStep] = useState<'form' | 'pay' | 'done'>(pending ? 'pay' : 'form')
  const [order, setOrder] = useState<QrOrder | null>(pending)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [email2, setEmail2] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [qrFailed, setQrFailed] = useState(false)
  const [sentTo, setSentTo] = useState('')

  const cartTotal = items.reduce((sum, i) => sum + getUnitPrice(i) * i.quantity, 0)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  async function submitForm(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const cleanEmail = email.trim().toLowerCase()
    if (name.trim().length < 3) return setError('Escribe tu nombre completo.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) return setError('El correo no parece válido. Revísalo.')
    if (cleanEmail !== email2.trim().toLowerCase()) return setError('Los dos correos no coinciden. Revísalos para que te llegue la información.')
    const digits = phone.replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '')
    if (!/^3\d{9}$/.test(digits)) return setError('Escribe tu celular de 10 dígitos (ejemplo: 3001234567).')

    setBusy(true)
    const r = await createQrOrder(items, { name: name.trim(), email: cleanEmail, phone: digits })
    setBusy(false)
    if ('error' in r) return setError(r.error)
    savePending(r.order)
    setOrder(r.order)
    setSentTo(cleanEmail)
    setStep('pay')
  }

  async function paid() {
    if (!order) return
    setBusy(true)
    setError(null)
    const err = await reportQrPayment(order)
    setBusy(false)
    if (err) return setError(err)
    clearPending()
    onDone()
    setStep('done')
  }

  function startOver() {
    clearPending()
    setOrder(null)
    setError(null)
    setStep('form')
  }

  const support = buildWhatsAppLink(
    order ? `Hola, necesito ayuda con mi pedido ${order.ref}.` : 'Hola, necesito ayuda para pagar con QR.',
  )

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4">
      <div className="w-full sm:max-w-md max-h-[96vh] max-h-[96dvh] flex flex-col bg-surface border border-white/10 rounded-t-2xl sm:rounded-2xl">
        <div className="shrink-0 flex items-center justify-between px-5 h-14 border-b border-white/10">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <QrCode className="w-5 h-5 text-neon-cyan" />
            {step === 'form' ? 'Tus datos' : step === 'pay' ? 'Paga con QR' : 'Pedido recibido'}
          </h2>
          <button onClick={onClose} aria-label="Cerrar" className="p-2 -mr-2 text-text-secondary hover:text-text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === 'form' && (
            <form id="qr-form" onSubmit={submitForm} className="flex flex-col gap-4">
              <div className="rounded-xl border border-white/10 bg-bg p-3 text-sm">
                {items.map((i) => (
                  <div key={`${i.product.id}-${i.accountType}`} className="flex justify-between gap-3 py-0.5">
                    <span className="text-text-secondary truncate">
                      {i.product.name} · {ACCOUNT_LABEL[i.accountType]} x{i.quantity}
                    </span>
                    <span className="shrink-0">{formatPrice(getUnitPrice(i) * i.quantity)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-white/10 mt-2 pt-2 font-semibold">
                  <span>Total</span>
                  <span className="text-neon-green">{formatPrice(cartTotal)}</span>
                </div>
              </div>

              <label className="text-sm">
                Nombre y apellido
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} className={`${inputCls} mt-1`} />
              </label>
              <label className="text-sm">
                Correo (aquí te llega la confirmación)
                <input type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} className={`${inputCls} mt-1`} />
              </label>
              <label className="text-sm">
                Confirma tu correo
                <input
                  type="email"
                  inputMode="email"
                  value={email2}
                  onChange={(e) => setEmail2(e.target.value)}
                  onPaste={(e) => e.preventDefault()}
                  autoComplete="off"
                  maxLength={120}
                  placeholder="Escríbelo de nuevo"
                  className={`${inputCls} mt-1`}
                />
              </label>
              <label className="text-sm">
                Celular (te escribimos por WhatsApp)
                <input type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" maxLength={16} placeholder="3001234567" className={`${inputCls} mt-1`} />
              </label>
              {error && <p className="text-sm text-neon-magenta">{error}</p>}
            </form>
          )}

          {step === 'pay' && order && (
            <div className="flex flex-col gap-5">
              <div className="text-center">
                <p className="text-xs text-text-secondary">Pedido {order.ref} · valor a pagar</p>
                <p className="flex items-center justify-center gap-1 font-display font-bold text-4xl text-neon-green mt-1">
                  {formatPrice(order.total)}
                  <CopyButton text={String(Math.round(order.total))} label="Copiar valor" />
                </p>
                <p className="text-xs text-text-secondary mt-1">Escribe este valor exacto al pagar.</p>
              </div>

              <div className="flex flex-col gap-3">
                <p className="text-sm font-semibold text-center">Paga con tu llave Bre-B</p>
                {cfg.key && (
                  <div className="w-full rounded-xl border border-white/10 bg-bg px-4 py-3 flex flex-col gap-3">
                    <div className="text-center min-w-0">
                      <p className="text-[11px] text-text-secondary">Llave Bre-B{cfg.holder ? ` · a nombre de ${cfg.holder}` : ''}</p>
                      <p className="font-semibold break-all select-all">{cfg.key}</p>
                    </div>
                    <CopyKeyButton text={cfg.key} />
                  </div>
                )}

                <div className="flex flex-col items-center gap-2 mt-2">
                  <p className="text-xs text-text-secondary text-center">¿Prefieres QR? Escanéalo con la app de tu banco desde otro dispositivo.</p>
                  {!qrFailed ? (
                    <img
                      src={cfg.image}
                      alt="Código QR para pagar"
                      width={224}
                      height={224}
                      onError={() => setQrFailed(true)}
                      className="w-56 h-56 object-contain rounded-xl bg-white p-2"
                    />
                  ) : (
                    <p className="text-sm text-text-secondary text-center">
                      No pudimos cargar el QR. Paga con la llave de arriba o escríbenos por WhatsApp.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-neon-cyan/30 bg-neon-cyan/5 p-4">
                <p className="text-sm font-semibold mb-2">Cómo pagar, paso a paso</p>
                <ol className="text-sm text-text-secondary list-decimal pl-5 flex flex-col gap-1.5">
                  <li>Toca <b className="text-text-primary">Copiar llave</b> (queda guardada para pegarla).</li>
                  <li>Abre <b className="text-text-primary">Nequi, Daviplata o la app de tu banco</b> y elige <b className="text-text-primary">pagar con llave Bre-B</b>.</li>
                  <li>Pega la llave y escribe el <b className="text-text-primary">valor exacto</b>: {formatPrice(order.total)}.</li>
                  <li>Revisa que el nombre sea <b className="text-text-primary">{cfg.holder || 'el de la tienda'}</b> y confirma el pago.</li>
                  <li>Cuando salga aprobado, vuelve aquí y pulsa el botón verde.</li>
                </ol>
                <p className="text-[11px] text-text-secondary mt-2">También puedes pagar con el QR: escanéalo con la cámara de tu app desde otro celular o computador.</p>
              </div>

              {error && <p className="text-sm text-neon-magenta">{error}</p>}

              <button
                onClick={paid}
                disabled={busy}
                className="flex items-center justify-center gap-2 bg-neon-green text-bg font-semibold rounded-full py-3.5 text-base sm:text-sm hover:brightness-110 disabled:opacity-60 transition"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Ya realicé el pago
              </button>
              <div className="flex items-center justify-between text-xs">
                <a href={support} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 text-text-secondary hover:text-neon-cyan">
                  <MessageCircle className="w-3.5 h-3.5" /> Necesito ayuda
                </a>
                <button onClick={startOver} className="py-2 text-text-secondary hover:text-neon-cyan underline">
                  Cambiar mis datos / empezar de nuevo
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="flex flex-col items-center text-center gap-3 py-4">
              <CheckCircle2 className="w-14 h-14 text-neon-green" />
              <h3 className="font-display font-bold text-2xl">¡Gracias por tu compra!</h3>
              <p className="text-sm text-text-secondary">
                Recibimos tu pedido <b className="text-text-primary">{order?.ref}</b>. Estamos validando tu pago y en unos minutos te escribimos por WhatsApp para entregarte tu juego.
              </p>
              <p className="text-sm text-text-secondary">
                {sentTo ? (
                  <>Te enviamos la confirmación a <b className="text-text-primary break-all">{sentTo}</b>.</>
                ) : (
                  'Te enviamos la confirmación al correo que registraste.'
                )}{' '}
                Si no la ves, revisa la carpeta de spam.
              </p>
            </div>
          )}
        </div>

        {step === 'form' && (
          <div className="shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/10">
            <button
              type="submit"
              form="qr-form"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 bg-neon-cyan text-bg font-semibold rounded-full py-3.5 text-base sm:text-sm hover:brightness-110 disabled:opacity-60 transition"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Continuar y ver el QR
            </button>
          </div>
        )}
        {step === 'done' && (
          <div className="shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/10">
            <button onClick={onClose} className="w-full bg-white/10 rounded-full py-3.5 text-base sm:text-sm font-semibold hover:bg-white/15 transition">
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
