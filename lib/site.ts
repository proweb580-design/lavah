// Данные заведения для шапки, футера и контактов. Замените на свои; на этапе 8 часть переедет в настройки админки.
export const site = {
  name: "Lavah",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  // Ссылки соцсетей: заглушки для портфолио, замените на свои аккаунты.
  telegram: "https://telegram.org" as string | null,
  instagram: "https://instagram.com" as string | null,
  facebook: "https://facebook.com" as string | null,
  // Логотипы карт в футере (для портфолио).
  cards: [
    { name: "Visa", logo: "/payments/visa.svg" },
    { name: "Mastercard", logo: "/payments/mastercard.svg" },
    { name: "Humo", logo: "/payments/humo.png" },
    { name: "Uzcard", logo: "/payments/uzcard.png" },
  ],
  heroImage: "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=1200&q=75",
}
