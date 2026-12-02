import "server-only"

import { api } from "@/lib/api/client"
import { env } from "@/lib/env"

const TIMEOUT_MS = 3000

export type ServiceStatus = {
  name: string
  url: string
  state: "online" | "degraded" | "offline"
  detail: string
}

/** The FastAPI backend's health endpoint. */
export async function checkBackend(): Promise<ServiceStatus> {
  const service = { name: "Backend", url: env.API_URL }

  try {
    const { data, response } = await api.GET("/health", {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    if (response.ok && data?.status === "ok") {
      return {
        ...service,
        state: "online",
        detail: "Search and sync are available.",
      }
    }

    return {
      ...service,
      state: "degraded",
      detail: `Health check returned ${response.status}.`,
    }
  } catch {
    return {
      ...service,
      state: "offline",
      detail: "Not reachable. Repositories, search and chat won't work.",
    }
  }
}

/** LM Studio, and whether it offers the model chat is configured to use. */
export async function checkLmStudio(): Promise<ServiceStatus> {
  const service = { name: "LM Studio", url: env.LMSTUDIO_HOST }

  try {
    const response = await fetch(`${env.LMSTUDIO_HOST}/v1/models`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })

    if (!response.ok) {
      return {
        ...service,
        state: "degraded",
        detail: `Models request returned ${response.status}.`,
      }
    }

    const body = (await response.json()) as { data?: { id?: unknown }[] }
    const models = (body.data ?? []).map((model) => model.id)

    return models.includes(env.LLM_MODEL)
      ? {
          ...service,
          state: "online",
          detail: `${env.LLM_MODEL} is available.`,
        }
      : {
          ...service,
          state: "degraded",
          detail: `Running, but ${env.LLM_MODEL} isn't available. Load it in LM Studio.`,
        }
  } catch {
    return {
      ...service,
      state: "offline",
      detail: "Not reachable. Chat can't answer until its server is running.",
    }
  }
}
