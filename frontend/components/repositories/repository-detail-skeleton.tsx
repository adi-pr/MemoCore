import { PageHeader } from "@/components/shell/page-header"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function RepositoryDetailSkeleton() {
  return (
    <>
      <PageHeader title="Repository" />
      <div
        className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6"
        role="status"
        aria-label="Loading repository"
      >
        <Card aria-hidden>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </CardContent>
        </Card>
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </>
  )
}
