import type { UIMessage } from "ai"
import { z } from "zod"

/** A search result the answer was grounded in, numbered as cited. */
export const chatSourceSchema = z.object({
  /** Citation number used in the answer, like [1]. */
  index: z.int().positive(),
  chunkId: z.string(),
  repositoryId: z.string(),
  repositoryName: z.string().nullable(),
  filePath: z.string(),
  headingPath: z.string().nullable(),
  /** The file on GitHub, when the repository is known. */
  url: z.url().nullable(),
  snippet: z.string(),
})

export type ChatSource = z.infer<typeof chatSourceSchema>

export const chatDataSchemas = {
  sources: z.array(chatSourceSchema),
}

export type ChatMessage = UIMessage<never, { sources: ChatSource[] }>

/** A repository the user can scope a question to. */
export type ChatRepository = {
  id: string
  name: string
  fullName: string
}
