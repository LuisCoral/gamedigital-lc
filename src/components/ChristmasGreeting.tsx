import { useState } from 'react'
import { X } from 'lucide-react'

// Banner navideño animado. Se muestra solo del 1 de diciembre al 6 de enero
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
      <div className="relative" role="note">
        <div className="xmas-banner">
        <div className="xmas-lights" aria-hidden="true"></div>
        <div className="xsnow" aria-hidden="true"><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span><span className="xs"></span></div>
        <div className="xcontent">
        <span className="xeyebrow">✦ Navidad 2026</span>
        <p className="xtitle">¡Feliz Navidad, Alejo!</p>
        <p className="xsub">te desea GAMEDIGITAL<span className="xacc">_LC</span></p>
        <p className="xnote">Gracias por un año increíble de juegos 🎮</p>
        </div>
        <div className="xtrees"><svg className="xtree xtree2" viewBox="0 0 160 196" aria-hidden="true">
        <defs><linearGradient id="xg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14854a"/><stop offset="1" stopColor="#07402a"/></linearGradient></defs>
        <ellipse cx="80" cy="186" rx="76" ry="9" fill="rgba(255,255,255,0.88)"/>
        <rect x="72" y="166" width="16" height="18" rx="2" fill="#6b4423"/>
        <polygon points="80,80 20,166 140,166" fill="url(#xg2)" stroke="#39ff88" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round"/><polygon points="80,44 30,124 130,124" fill="url(#xg2)" stroke="#39ff88" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round"/><polygon points="80,16 40,86 120,86" fill="url(#xg2)" stroke="#39ff88" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round"/>
        <path d="M44,80 Q80,98 116,80" fill="none" stroke="#ffd34d" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.5 6"/><path d="M36,118 Q80,140 124,118" fill="none" stroke="#ffd34d" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.5 6"/><path d="M26,160 Q80,186 134,160" fill="none" stroke="#ffd34d" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.5 6"/>
        <circle className="xb" cx="62" cy="52" r="3.2" fill="#ff4d5a"/><circle className="xb" cx="98" cy="60" r="3.2" fill="#ffd34d"/><circle className="xb" cx="80" cy="38" r="3.2" fill="#00f5ff"/><circle className="xb" cx="52" cy="100" r="3.2" fill="#ffd34d"/><circle className="xb" cx="80" cy="96" r="3.2" fill="#ff4dd8"/><circle className="xb" cx="110" cy="102" r="3.2" fill="#ff4d5a"/><circle className="xb" cx="40" cy="142" r="3.2" fill="#00f5ff"/><circle className="xb" cx="66" cy="136" r="3.2" fill="#ff4d5a"/><circle className="xb" cx="94" cy="140" r="3.2" fill="#ffd34d"/><circle className="xb" cx="120" cy="142" r="3.2" fill="#ff4dd8"/><circle className="xb" cx="80" cy="120" r="3.2" fill="#39ff88"/><circle className="xb" cx="58" cy="76" r="3.2" fill="#ff4dd8"/><circle className="xb" cx="104" cy="78" r="3.2" fill="#00f5ff"/>
        <path className="xstar" d="M80 -2 L84.4 9.4 L96.6 10 L87.1 17.6 L90.3 29.4 L80 22.8 L69.7 29.4 L72.9 17.6 L63.4 10 L75.6 9.4 Z" fill="#ffd34d" stroke="#fff3b0" strokeWidth=".8" strokeLinejoin="round"/>
        </svg><svg className="xtree xtree1" viewBox="0 0 160 196" aria-hidden="true">
        <defs><linearGradient id="xg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14854a"/><stop offset="1" stopColor="#07402a"/></linearGradient></defs>
        <ellipse cx="80" cy="186" rx="76" ry="9" fill="rgba(255,255,255,0.88)"/>
        <rect x="72" y="166" width="16" height="18" rx="2" fill="#6b4423"/>
        <polygon points="80,80 20,166 140,166" fill="url(#xg)" stroke="#39ff88" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round"/><polygon points="80,44 30,124 130,124" fill="url(#xg)" stroke="#39ff88" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round"/><polygon points="80,16 40,86 120,86" fill="url(#xg)" stroke="#39ff88" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round"/>
        <path d="M44,80 Q80,98 116,80" fill="none" stroke="#ffd34d" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.5 6"/><path d="M36,118 Q80,140 124,118" fill="none" stroke="#ffd34d" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.5 6"/><path d="M26,160 Q80,186 134,160" fill="none" stroke="#ffd34d" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="0.5 6"/>
        <circle className="xb" cx="62" cy="52" r="3.2" fill="#ff4d5a"/><circle className="xb" cx="98" cy="60" r="3.2" fill="#ffd34d"/><circle className="xb" cx="80" cy="38" r="3.2" fill="#00f5ff"/><circle className="xb" cx="52" cy="100" r="3.2" fill="#ffd34d"/><circle className="xb" cx="80" cy="96" r="3.2" fill="#ff4dd8"/><circle className="xb" cx="110" cy="102" r="3.2" fill="#ff4d5a"/><circle className="xb" cx="40" cy="142" r="3.2" fill="#00f5ff"/><circle className="xb" cx="66" cy="136" r="3.2" fill="#ff4d5a"/><circle className="xb" cx="94" cy="140" r="3.2" fill="#ffd34d"/><circle className="xb" cx="120" cy="142" r="3.2" fill="#ff4dd8"/><circle className="xb" cx="80" cy="120" r="3.2" fill="#39ff88"/><circle className="xb" cx="58" cy="76" r="3.2" fill="#ff4dd8"/><circle className="xb" cx="104" cy="78" r="3.2" fill="#00f5ff"/>
        <path className="xstar" d="M80 -2 L84.4 9.4 L96.6 10 L87.1 17.6 L90.3 29.4 L80 22.8 L69.7 29.4 L72.9 17.6 L63.4 10 L75.6 9.4 Z" fill="#ffd34d" stroke="#fff3b0" strokeWidth=".8" strokeLinejoin="round"/>
        <g><rect x="6" y="160" width="26" height="24" rx="3" fill="#d6249f"/><rect x="17" y="160" width="4" height="24" fill="#ffd34d"/><rect x="6" y="169" width="26" height="4" fill="#ffd34d"/>
        <rect x="128" y="166" width="22" height="18" rx="3" fill="#0aa9c9"/><rect x="137" y="166" width="4" height="18" fill="#ffffff"/><rect x="128" y="172" width="22" height="4" fill="#ffffff"/>
        <rect x="104" y="172" width="16" height="12" rx="2" fill="#e4000f"/><rect x="110" y="172" width="4" height="12" fill="#ffd34d"/></g></svg></div>
        </div>
        <button
          onClick={close}
          aria-label="Cerrar saludo"
          className="absolute top-3 right-2 z-10 p-2.5 text-white/70 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
