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
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5] rounded-xl" />
        ))}
      </div>
    </Container>
  )
}
