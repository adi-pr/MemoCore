import type { Repository, SearchResult } from "@/lib/api/types"
import { messageText } from "@/lib/chat/messages"
import type { ChatMessage, ChatSource } from "@/lib/chat/types"
import { githubUrl } from "@/lib/repositories"

const SNIPPET_LENGTH = 240

const SYSTEM_PROMPT = `You are MemoCore, an assistant that answers questions from the user's own Markdown notes and documentation.

Answer using only the numbered sources below. If they don't contain the answer, say you couldn't find it in the user's repositories rather than guessing.

Cite the sources you use with their numbers in square brackets, like [1] or [2][3], right after the statement they support. Format answers in Markdown and keep them concise.`

/** The text of the most recent user message: the question to search for. */
export function latestUserText(messages: ChatMessage[]): string {
  const message = messages.findLast((message) => message.role === "user")

  return message ? messageText(message).trim() : ""
}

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

/** Numbers the search results as citable sources and links them to GitHub. */
export function toSources(
  results: SearchResult[],
  repositories: Repository[],
): ChatSource[] {
  const byId = new Map(
    repositories.map((repository) => [repository.id, repository]),
  )

  return results.map((result, position) => {
    const repository = byId.get(result.repository_id)
    const content = result.content.replace(/\s+/g, " ").trim()

    return {
      index: position + 1,
      chunkId: result.chunk_id,
      repositoryId: result.repository_id,
      repositoryName: repository?.full_name ?? null,
      filePath: result.file_path,
      headingPath: result.heading_path,
      url: repository ? fileUrl(repository, result.file_path) : null,
      snippet:
        content.length > SNIPPET_LENGTH
          ? `${content.slice(0, SNIPPET_LENGTH).trimEnd()}…`
          : content,
    }
  })
}

function fileUrl(repository: Repository, filePath: string): string {
  const path = filePath.split("/").map(encodeURIComponent).join("/")
  const branch = encodeURIComponent(repository.default_branch)

  return `${githubUrl(repository)}/blob/${branch}/${path}`
}

/** System instructions with the retrieved chunks as numbered sources. */
export function buildInstructions(results: SearchResult[]): string {
  const sources = results.map((result, position) => {
    const location = result.heading_path
      ? `${result.file_path} > ${result.heading_path}`
      : result.file_path

    return `[${position + 1}] ${location}\n${result.content}`
  })

  return `${SYSTEM_PROMPT}\n\nSources:\n\n${sources.join("\n\n---\n\n")}`
}
