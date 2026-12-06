import { ArrowRightIcon } from "lucide-react"

import { ButtonLink } from "@/components/shop/button-link"
import { cn } from "@/lib/utils"

export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 md:px-8", className)} {...props} />
}

export function Section({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string
  description?: string
  action?: { href: string; label: string }
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn("py-10 md:py-14", className)}>
      <Container className="flex flex-col gap-6 md:gap-8">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="type-display-md text-balance">{title}</h2>
            {description && <p className="max-w-xl text-muted-foreground">{description}</p>}
          </div>
          {action && (
            <ButtonLink href={action.href} variant="ghost" className="shrink-0">
              {action.label}
              <ArrowRightIcon data-icon="inline-end" />
            </ButtonLink>
          )}
        </div>
        {children}
      </Container>
    </section>
  )
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <Container className="flex flex-col gap-3 pt-8 pb-6 md:pt-12 md:pb-8">
      {children}
      <h1 className="type-display-lg text-balance">{title}</h1>
      {description && <p className="max-w-2xl text-muted-foreground">{description}</p>}
    </Container>
  )
}
