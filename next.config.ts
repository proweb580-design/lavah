import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const dev = process.env.NODE_ENV !== "production"

// Внешние адреса, к которым обращается браузер: тайлы и геокодер карты, фото товаров, карта на «Контактах».
// Оплата Payme/Click — переход на их страницу, CSP его не ограничивает.
// shortcut: 'unsafe-inline' для скриптов, потому что nonce делает все страницы динамическими (без ISR каталога).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://api-maps.yandex.ru https://suggest-maps.yandex.ru https://*.maps.yandex.net https://yandex.ru https://yastatic.net${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' blob:",
  "img-src 'self' data: blob: https://*.maps.yandex.net https://api-maps.yandex.ru https://*.api-maps.yandex.ru https://yandex.ru https://yastatic.net https://images.unsplash.com https://*.public.blob.vercel-storage.com",
  "font-src 'self'",
  `connect-src 'self' https://nominatim.openstreetmap.org https://api-maps.yandex.ru https://suggest-maps.yandex.ru https://*.maps.yandex.net https://yandex.ru${dev ? " ws:" : ""}`,
  "frame-src https://www.openstreetmap.org https://api-maps.yandex.ru",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Геолокация нужна кнопке «Я здесь» в оформлении.
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
  experimental: {
    // Локальная prisma dev держит одно соединение: собираем в один поток, если задан пул из 1.
    ...(process.env.DATABASE_POOL_MAX === "1" && { cpus: 1 }),
    // Фото товаров загружаются через Server Action; Vercel принимает тело до 4,5 МБ.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
}

export default createNextIntlPlugin()(nextConfig)
