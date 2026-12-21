// Configuración centralizada de GAMEDIGITAL_LC.
// Cambia estos valores aquí y se reflejan en todo el sitio.

export const STORE_CONFIG = {
  name: 'GAMEDIGITAL_LC',
  tagline: 'Tienda de videojuegos',
  whatsappNumber: '573180625499', // GAMEDIGITAL_LC
  whatsappDefaultMessage: 'Hola, quiero información sobre GAMEDIGITAL_LC',
  socials: {
    instagram: 'https://instagram.com/gamedigital_lc',
    facebook: 'https://facebook.com/gamedigital_lc',
    tiktok: 'https://tiktok.com/@gamedigital_lc',
  },
  currency: 'COP',
  // Pago con QR (Bre-B). Se activa (enabled: true) cuando ya estén el QR, la llave
  // y los correos configurados en Supabase.
  qrPayment: {
    enabled: true,
    image: '/pagos/qr-breb.png', // imagen del QR de tu llave Bre-B (public/pagos/qr-breb.png)
    key: 'luis100p@hotmail.com', // tu llave Bre-B tal como la comparte tu banco (ej: @gamedigital o tu celular)
    holder: 'Luis Coral', // nombre que le aparece al cliente al pagar
  },
}
