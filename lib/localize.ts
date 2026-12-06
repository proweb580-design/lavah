import type { Locale } from "@/i18n/routing"
import type { Localized } from "@/lib/types"

/** Текст из БД на нужном языке; если перевода нет, русский. */
export const l = (text: Localized, locale: Locale) => text[locale] || text.ru
