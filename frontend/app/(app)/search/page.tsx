import type { Metadata } from "next"
import { Suspense } from "react"

import { RepositoriesError } from "@/components/repositories/repositories-error"
import { SearchForm } from "@/components/search/search-form"
import { SearchResults } from "@/components/search/search-results"
import { SearchResultsSkeleton } from "@/components/search/search-results-skeleton"
import { PageHeader } from "@/components/shell/page-header"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api/client"
import { ApiError, unwrap } from "@/lib/api/errors"
import type { Repository } from "@/lib/api/types"
import { parseSearchParams } from "@/lib/search"
import { toRepositoryOptions } from "@/lib/repositories"

export const metadata: Metadata = { title: "Search · MemoCore" }

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { query, repositoryId } = parseSearchParams(await searchParams)

  return (
    <>
      <PageHeader title="Search" />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-6">
        <Suspense fallback={<Skeleton className="h-9 w-full" />}>
          <SearchArea query={query} repositoryId={repositoryId} />
        </Suspense>
      </div>
    </>
  )
}

async function SearchArea({
  query,
  repositoryId,
}: {
  query: string
  repositoryId: string | null
}) {
  let repositories: Repository[]

  try {
    repositories = await unwrap(api.GET("/repositories"))
  } catch (error) {
    if (error instanceof ApiError) {
      return <RepositoriesError message={error.message} />
    }

    throw error
  }

  return (
    <>
      <SearchForm
        query={query}
        repositoryId={repositoryId}
        repositories={toRepositoryOptions(repositories)}
      />
      {query ? (
        // Keyed so a new search shows the skeleton instead of stale results.
        <Suspense
          key={`${query}\0${repositoryId}`}
          fallback={<SearchResultsSkeleton />}
        >
          <SearchResults
            query={query}
            repositoryId={repositoryId}
            repositories={repositories}
          />
        </Suspense>
      ) : (
        <p className="px-1 text-sm text-muted-foreground">
          Finds the passages in your notes that best match what you type,
          without writing an answer. Useful for checking what chat will have to
          work with.
        </p>
      )}
    </>
  )
}
