import Image from "next/image"
import { ArrowRightIcon } from "lucide-react"

import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { l } from "@/lib/localize"
import type { Localized } from "@/lib/types"

type Promo = { id: string; title: Localized; text: Localized; image: string; href: string }

/** Карточки акций: горизонтальная прокрутка на телефоне, сетка на компьютере. */
export function PromoCards({ promotions, locale }: { promotions: Promo[]; locale: Locale }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
      {promotions.map((p) => (
        <li key={p.id} className="w-[82%] shrink-0 snap-start md:w-auto">
          <Link
            href={p.href}
            className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-xl bg-card p-6 sm:aspect-[4/3] md:aspect-[4/5] lg:aspect-[5/4]"
          >
            <Image
              src={p.image}
              alt=""
              fill
              sizes="(min-width: 768px) 33vw, 82vw"
              className="object-cover transition-transform duration-700 ease-out-strong [@media(hover:hover)]:group-hover:scale-105"
            />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <span className="relative flex flex-col gap-2 text-white">
              <span className="type-display-md text-balance">{l(p.title, locale)}</span>
              <span className="text-sm text-white/80">{l(p.text, locale)}</span>
              <ArrowRightIcon className="mt-1 size-5 transition-transform duration-300 ease-out-strong [@media(hover:hover)]:group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
