import { Link } from "@/i18n/navigation"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** Эмблема: плитка цвета Ember, белое пламя с горячей сердцевиной (Mustard). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="24" height="24" rx="7" fill="var(--primary)" />
      <g transform="translate(12 12.6) scale(.66) translate(-12 -12)">
        <path
          fill="#fff"
          d="M12 1.5s-8 6.3-8 13a8 8 0 0 0 16 0c0-4-2.4-7-4-8.6.1 2.5-1.1 4-2.5 4.6.6-3.6-1.5-9-1.5-9Z"
        />
        <path fill="var(--mustard)" d="M12 12s-3 2.4-3 5a3 3 0 0 0 6 0c0-2.6-3-5-3-5Z" />
      </g>
    </svg>
  )
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-sm" aria-label={site.name}>
      <LogoMark />
      <span translate="no" className="font-display text-xl font-bold tracking-tight">{site.name}</span>
    </Link>
  )
}
