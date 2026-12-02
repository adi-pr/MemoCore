import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  validateUIMessages,
} from "ai"
import { z } from "zod"

import { api } from "@/lib/api/client"
import { unwrap } from "@/lib/api/errors"
import {
  buildInstructions,
  latestUserText,
  toSources,
} from "@/lib/chat/context"
import { describeChatError, searchError } from "@/lib/chat/errors"
import { chatDataSchemas, type ChatMessage } from "@/lib/chat/types"
import { env } from "@/lib/env"
import { dedupeResults } from "@/lib/search"
import { chatModel } from "@/lib/llm"
import { getUser } from "@/lib/session"

/** Chunks passed to the model as sources for each question. */
const SOURCE_COUNT = 6
/** Fetched before removing duplicates, so enough unique chunks remain. */
const SEARCH_TOP_K = SOURCE_COUNT * 2

const NOT_FOUND =
  "I couldn't find anything about that in your repositories. Try rephrasing, or check that the repository has synced."

const requestSchema = z.object({
  messages: z.array(z.unknown()).min(1),
  repositoryId: z.guid().nullish(),
})

export async function POST(request: Request) {
  if (!(await getUser())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null))

  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 })
  }

  let messages: ChatMessage[]

  try {
    messages = await validateUIMessages<ChatMessage>({
      messages: parsed.data.messages,
      dataSchemas: chatDataSchemas,
    })
  } catch {
    return Response.json({ error: "Invalid messages" }, { status: 400 })
  }

  const question = latestUserText(messages)

  if (!question) {
    return Response.json({ error: "Ask a question first" }, { status: 400 })
  }

  const repositoryId = parsed.data.repositoryId ?? null
  const signal = request.signal

  const onError = (error: unknown) => describeChatError(error, env.LLM_MODEL)

  const stream = createUIMessageStream<ChatMessage>({
    originalMessages: messages,
    onError,
    async execute({ writer }) {
      writer.write({ type: "start" })

      // Repository names only label the sources, so a failure there
      // shouldn't stop the answer.
      const [searchResults, repositories] = await Promise.all([
        unwrap(
          api.POST("/search", {
            body: {
              query: question,
              top_k: SEARCH_TOP_K,
              repository_id: repositoryId,
            },
            signal,
          }),
        ).catch((error: unknown) => {
          throw searchError(error)
        }),
        unwrap(api.GET("/repositories", { signal })).catch(() => []),
      ])

      const results = dedupeResults(searchResults, SOURCE_COUNT)

      if (results.length === 0) {
        writer.write({ type: "text-start", id: "not-found" })
        writer.write({ type: "text-delta", id: "not-found", delta: NOT_FOUND })
        writer.write({ type: "text-end", id: "not-found" })
        writer.write({ type: "finish" })
        return
      }

      writer.write({
        type: "data-sources",
        id: "sources",
        data: toSources(results, repositories),
      })

      const result = streamText({
        model: chatModel,
        instructions: buildInstructions(results),
        messages: await convertToModelMessages(messages),
        abortSignal: signal,
      })

      writer.merge(
        toUIMessageStream({ stream: result.stream, sendStart: false, onError }),
      )
    },
  })

  return createUIMessageStreamResponse({ stream })
}
