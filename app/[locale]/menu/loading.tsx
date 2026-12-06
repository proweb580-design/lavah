import { Skeleton } from "@/components/ui/skeleton"
import { Container } from "@/components/shop/section"

export default function Loading() {
  return (
    <Container className="flex flex-col gap-6 pt-12">
      <Skeleton className="h-12 w-64 rounded-sm" />
      <div className="flex gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-sm" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
        ))}
      </div>
    </Container>
  )
}
