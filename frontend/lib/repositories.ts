import type { Repository } from "@/lib/api/types"

export function githubUrl(repository: Pick<Repository, "full_name">): string {
  return `https://github.com/${repository.full_name}`
}

/** Active repositories first, keeping the backend's newest-first order. */
export function sortRepositories(repositories: Repository[]): Repository[] {
  return [...repositories].sort(
    (a, b) => Number(b.is_active) - Number(a.is_active),
  )
}

/** True while the repository's latest sync is queued or in progress. */
export function isSyncing(repository: Pick<Repository, "latest_sync_job">) {
  const status = repository.latest_sync_job?.status
  return status === "pending" || status === "running"
}

/** Value of the "All repositories" choice in repository pickers. */
export const ALL_REPOSITORIES = "all"

/** What a repository picker needs to show. */
export type RepositoryOption = {
  id: string
  fullName: string
}

/** Active repositories as picker options. */
export function toRepositoryOptions(
  repositories: Repository[],
): RepositoryOption[] {
  return repositories
    .filter((repository) => repository.is_active)
    .map((repository) => ({
      id: repository.id,
      fullName: repository.full_name,
    }))
}
