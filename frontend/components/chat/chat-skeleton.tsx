import { PageHeader } from "@/components/shell/page-header"
import { Skeleton } from "@/components/ui/skeleton"

export function ChatSkeleton() {
  return (
    <>
      <PageHeader title="Chat" />
      <div
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-4 pb-[15vh]"
        role="status"
        aria-label="Loading chat"
      >
        <div className="flex flex-col gap-2 px-1" aria-hidden>
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>
        <Skeleton className="h-28 w-full rounded-xl" aria-hidden />
      </div>
    </>
  )
}
