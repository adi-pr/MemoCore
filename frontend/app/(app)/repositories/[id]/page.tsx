import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { RepositoriesError } from "@/components/repositories/repositories-error"
import { RepositoryActionsMenu } from "@/components/repositories/repository-actions-menu"
import { RepositoryDetailSkeleton } from "@/components/repositories/repository-detail-skeleton"
import { RepositoryOverview } from "@/components/repositories/repository-overview"
import { SyncHistory } from "@/components/repositories/sync-history"
import { SyncPoller } from "@/components/repositories/sync-poller"
import { SyncRepositoryButton } from "@/components/repositories/sync-repository-button"
import { PageHeader } from "@/components/shell/page-header"
import { api } from "@/lib/api/client"
import { ApiError, unwrap } from "@/lib/api/errors"
import type { Repository, SyncJob } from "@/lib/api/types"
import { isSyncing } from "@/lib/repositories"

export const metadata: Metadata = { title: "Repository · MemoCore" }

export default async function RepositoryPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <Suspense fallback={<RepositoryDetailSkeleton />}>
      <RepositoryDetail id={id} />
    </Suspense>
  )
}

async function RepositoryDetail({ id }: { id: string }) {
  const path = { params: { path: { repository_id: id } } }

  let repository: Repository
  let jobs: SyncJob[]

  try {
    ;[repository, jobs] = await Promise.all([
      unwrap(api.GET("/repositories/{repository_id}", path)),
      unwrap(api.GET("/repositories/{repository_id}/sync-jobs", path)),
    ])
  } catch (error) {
    if (error instanceof ApiError) {
      // A malformed id fails validation (422) before the lookup.
      if (error.status === 404 || error.status === 422) notFound()

      return (
        <>
          <PageHeader title="Repository" />
          <RepositoriesError message={error.message} />
        </>
      )
    }

    throw error
  }

  const now = new Date()

  return (
    <>
      <SyncPoller active={repository.is_active && isSyncing(repository)} />
      <PageHeader
        title={repository.full_name}
        actions={
          <>
            <SyncRepositoryButton repository={repository} />
            <RepositoryActionsMenu repository={repository} />
          </>
        }
      />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6">
        <RepositoryOverview repository={repository} now={now} />
        <section className="flex flex-col gap-3" aria-labelledby="sync-history">
          <h2 id="sync-history" className="text-sm font-medium">
            Sync history
          </h2>
          <SyncHistory jobs={jobs} now={now} />
        </section>
      </div>
    </>
  )
}
