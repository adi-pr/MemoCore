import type { Repository, SearchResult } from "@/lib/api/types"
import { ALL_REPOSITORIES, githubUrl } from "@/lib/repositories"

/**
 * Drops repeated chunks, keeping the best-ranked copy, and returns at most
 * `limit` results. The backend keeps chunks from every synced commit, so an
 * unchanged file shows up once per commit.
 */
export function dedupeResults(
  results: SearchResult[],
  limit: number,
): SearchResult[] {
  const seen = new Set<string>()
  const unique: SearchResult[] = []

  for (const result of results) {
    const key = `${result.repository_id}\0${result.file_path}\0${result.content}`

    if (seen.has(key)) continue

    seen.add(key)
    unique.push(result)

    if (unique.length === limit) break
  }

  return unique
}

/** A file on the repository's default branch on GitHub. */
export function fileUrl(repository: Repository, filePath: string): string {
  const branch = encodeSegments(repository.default_branch)

  return `${githubUrl(repository)}/blob/${branch}/${encodeSegments(filePath)}`
}

function encodeSegments(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/")
}

/** The query and repository filter from the search page's URL. */
export function parseSearchParams(
  params: Record<string, string | string[] | undefined>,
): { query: string; repositoryId: string | null } {
  const query = typeof params.q === "string" ? params.q.trim() : ""
  const repository = params.repository

  return {
    query,
    repositoryId:
      typeof repository === "string" &&
      repository !== "" &&
      repository !== ALL_REPOSITORIES
        ? repository
        : null,
  }
}
