import { APICallError } from "ai"

import { ApiError } from "@/lib/api/errors"

/** Thrown when retrieval fails, so the chat can say which step broke. */
export class SearchError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = "SearchError"
  }
}

/**
 * The message shown in the chat when an answer fails. Errors from the
 * model are reported as LM Studio problems; anything else stays generic so
 * server details don't leak.
 */
export function describeChatError(error: unknown, model: string): string {
  if (error instanceof SearchError) {
    return error.message
  }

  if (APICallError.isInstance(error)) {
    if (error.statusCode === undefined) {
      return "Couldn't reach LM Studio. Check that its server is running."
    }

    return `LM Studio couldn't answer (${error.statusCode}). Check that ${model} is loaded.`
  }

  return "Something went wrong while answering. Try again."
}

/** Wraps a backend failure during search in a SearchError. */
export function searchError(error: unknown): SearchError {
  const detail = error instanceof ApiError ? error.message : "Unexpected error"

  return new SearchError(`Couldn't search your repositories: ${detail}.`, {
    cause: error,
  })
}
