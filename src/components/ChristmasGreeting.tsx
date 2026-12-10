import { useState } from 'react'
import { TreePine, X } from 'lucide-react'

// Saludo navideño discreto. Se muestra solo del 1 de diciembre al 6 de enero
// y el cliente puede cerrarlo (se acuerda de que lo cerró).
const STORAGE_KEY = 'gd_navidad_cerrado'

function inSeason(): boolean {
  const now = new Date()
  const month = now.getMonth() // 0 = enero
  return month === 11 || (month === 0 && now.getDate() <= 6)
}

function wasClosed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === String(new Date().getFullYear() + (new Date().getMonth() === 0 ? -1 : 0))
  } catch {
    return false
  }
}

export default function ChristmasGreeting() {
  const [closed, setClosed] = useState(wasClosed)
  if (closed || !inSeason()) return null

  function close() {
    setClosed(true)
    try {
      const y = new Date().getFullYear() + (new Date().getMonth() === 0 ? -1 : 0)
      localStorage.setItem(STORAGE_KEY, String(y))
    } catch {
      /* sin almacenamiento: solo se oculta ahora */
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-5 pt-4">
      <div
        role="note"
        className="xmas-card relative overflow-hidden rounded-xl border border-white/10 bg-surface/80 backdrop-blur"
      >
        {/* Luces navideñas */}
        <div className="xmas-lights pointer-events-none absolute inset-x-0 top-0 h-2" aria-hidden="true" />

        <div className="flex items-center gap-3 sm:gap-4 pl-4 pr-2 pt-4 pb-3">
          <span className="shrink-0 grid place-items-center w-10 h-10 rounded-full bg-neon-green/10 border border-neon-green/30 text-neon-green">
            <TreePine className="w-5 h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-lg sm:text-xl leading-tight">
              <span className="bg-gradient-to-r from-neon-green to-neon-cyan bg-clip-text text-transparent">
                ¡Feliz Navidad!
              </span>{' '}
              <span className="text-text-primary">les desea GAMEDIGITAL</span>
              <span className="text-neon-cyan">_LC</span> 🎄
            </p>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
              Gracias por acompañarnos este año. Que lleguen muchos juegos nuevos a tu casa.
            </p>
          </div>
          <button
            onClick={close}
            aria-label="Cerrar saludo"
            className="shrink-0 p-2.5 text-text-secondary hover:text-text-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
