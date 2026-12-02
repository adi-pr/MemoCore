import { FileText, SearchX } from "lucide-react"

import { MessageResponse } from "@/components/ai-elements/message"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { api } from "@/lib/api/client"
import { ApiError, unwrap } from "@/lib/api/errors"
import type { Repository, SearchResult } from "@/lib/api/types"
import { dedupeResults, fileUrl } from "@/lib/search"

/** Results shown per search. */
const RESULT_COUNT = 10

type SearchResultsProps = {
  query: string
  repositoryId: string | null
  repositories: Repository[]
}

export async function SearchResults({
  query,
  repositoryId,
  repositories,
}: SearchResultsProps) {
  let results: SearchResult[]

  try {
    results = dedupeResults(
      await unwrap(
        api.POST("/search", {
          body: {
            query,
            // Extra, so enough remain once duplicates are dropped.
            top_k: RESULT_COUNT * 2,
            repository_id: repositoryId,
          },
        }),
      ),
      RESULT_COUNT,
    )
  } catch (error) {
    if (error instanceof ApiError) {
      return (
        <Alert variant="destructive">
          <AlertTitle>Search failed</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )
    }

    throw error
  }

  if (results.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>No matches</EmptyTitle>
          <EmptyDescription>
            Nothing in your synced repositories matches “{query}”.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const byId = new Map(
    repositories.map((repository) => [repository.id, repository]),
  )

  return (
    <ol className="flex flex-col gap-4" aria-label="Search results">
      {results.map((result) => (
        <li key={result.chunk_id}>
          <ResultCard
            result={result}
            repository={byId.get(result.repository_id) ?? null}
          />
        </li>
      ))}
    </ol>
  )
}

function ResultCard({
  result,
  repository,
}: {
  result: SearchResult
  repository: Repository | null
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex min-w-0 items-center gap-1.5">
          <FileText
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
          {repository ? (
            <a
              href={fileUrl(repository, result.file_path)}
              target="_blank"
              rel="noreferrer"
              className="truncate hover:underline"
            >
              {result.file_path}
              <span className="sr-only"> (opens GitHub)</span>
            </a>
          ) : (
            <span className="truncate">{result.file_path}</span>
          )}
        </CardTitle>
        {result.heading_path && (
          <CardDescription className="truncate">
            {result.heading_path}
          </CardDescription>
        )}
        <CardAction
          className="font-mono text-xs text-muted-foreground tabular-nums"
          title="Relevance from the reranker, 0 to 1"
        >
          {result.similarity.toFixed(2)}
        </CardAction>
      </CardHeader>
      <CardContent className="max-h-72 overflow-y-auto text-sm">
        <MessageResponse>{result.content}</MessageResponse>
      </CardContent>
      {repository && (
        <CardFooter className="text-xs text-muted-foreground">
          {repository.full_name}
        </CardFooter>
      )}
    </Card>
  )
}
