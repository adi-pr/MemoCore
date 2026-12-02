import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function SearchResultsSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Searching">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} size="sm" aria-hidden>
          <CardHeader>
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-32" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
