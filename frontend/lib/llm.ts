import "server-only"
import { createOpenAICompatible } from "@ai-sdk/openai-compatible"

import { env } from "@/lib/env"

const lmstudio = createOpenAICompatible({
  name: "lmstudio",
  baseURL: `${env.LMSTUDIO_HOST}/v1`,
})

/** The LM Studio model that writes chat answers. */
export const chatModel = lmstudio.chatModel(env.LLM_MODEL)
