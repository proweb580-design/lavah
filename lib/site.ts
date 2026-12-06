// Данные заведения для шапки, футера и контактов. Замените на свои; на этапе 8 часть переедет в настройки админки.
export const site = {
  name: "Lavah",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  telegram: null as string | null, // например "https://t.me/your_channel"
  instagram: null as string | null, // например "https://instagram.com/your_account"
  cards: ["Visa", "Mastercard", "Humo", "Uzcard"], // карты, которые принимает курьер
  heroImage: "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?auto=format&fit=crop&w=1200&q=75",
}
