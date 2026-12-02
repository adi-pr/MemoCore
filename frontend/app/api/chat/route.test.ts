import { simulateReadableStream } from "ai"
import { MockLanguageModelV4 } from "ai/test"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { makeRepository } from "@/test/fixtures"

const mocks = vi.hoisted(() => ({
  POST: vi.fn(),
  GET: vi.fn(),
  getUser: vi.fn(),
  model: { current: null as unknown },
}))

vi.mock("@/lib/api/client", () => ({
  api: { POST: mocks.POST, GET: mocks.GET },
}))
vi.mock("@/lib/session", () => ({ getUser: mocks.getUser }))
vi.mock("@/lib/llm", () => ({
  get chatModel() {
    return mocks.model.current
  },
}))

const { POST } = await import("@/app/api/chat/route")

const REPOSITORY_ID = "00000000-0000-0000-0000-000000000001"

const searchResult = {
  chunk_id: "chunk-1",
  document_id: "doc-1",
  repository_id: REPOSITORY_ID,
  repository_version_id: "version-1",
  file_path: "docs/deploy.md",
  heading_path: "Deploy",
  content: "Run docker compose up.",
  similarity: 0.9,
}

function respond(status: number, body: unknown) {
  const response = new Response(JSON.stringify(body), { status })
  return status < 400 ? { data: body, response } : { error: body, response }
}

function answerWith(text: string) {
  const model = new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "text-start", id: "t" },
          { type: "text-delta", id: "t", delta: text },
          { type: "text-end", id: "t" },
          {
            type: "finish",
            finishReason: { unified: "stop", raw: undefined },
            usage: {
              inputTokens: {
                total: 1,
                noCache: 1,
                cacheRead: undefined,
                cacheWrite: undefined,
              },
              outputTokens: { total: 1, text: 1, reasoning: undefined },
            },
          },
        ],
      }),
    }),
  })
  mocks.model.current = model
  return model
}

function ask(body: Record<string, unknown>) {
  return POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({
        messages: [
          {
            id: "m1",
            role: "user",
            parts: [{ type: "text", text: "How do I deploy?" }],
          },
        ],
        ...body,
      }),
    }),
  )
}

/** The chunks of a UI message stream response. */
async function chunks(response: Response) {
  const text = await response.text()

  return text
    .split("\n")
    .filter((line) => line.startsWith("data: ") && line !== "data: [DONE]")
    .map((line) => JSON.parse(line.slice(6)))
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getUser.mockResolvedValue({ id: "owner" })
  mocks.GET.mockResolvedValue(respond(200, [makeRepository()]))
})

describe("POST /api/chat", () => {
  it("rejects signed-out requests", async () => {
    mocks.getUser.mockResolvedValue(null)

    const response = await ask({})

    expect(response.status).toBe(401)
    expect(mocks.POST).not.toHaveBeenCalled()
  })

  it("rejects requests without messages", async () => {
    const response = await ask({ messages: [] })

    expect(response.status).toBe(400)
  })

  it("searches, sends the sources and streams the answer", async () => {
    // The same chunk from an older commit is dropped.
    mocks.POST.mockResolvedValue(
      respond(200, [
        searchResult,
        { ...searchResult, chunk_id: "chunk-old", repository_version_id: "v0" },
      ]),
    )
    const model = answerWith("Use Docker [1].")

    const response = await ask({ repositoryId: REPOSITORY_ID })
    const parts = await chunks(response)

    expect(mocks.POST).toHaveBeenCalledWith("/search", {
      body: {
        query: "How do I deploy?",
        top_k: 12,
        repository_id: REPOSITORY_ID,
      },
      signal: expect.any(AbortSignal),
    })

    const sources = parts.find((part) => part.type === "data-sources")
    expect(sources.data).toHaveLength(1)
    expect(sources.data[0]).toMatchObject({
      index: 1,
      filePath: "docs/deploy.md",
      url: "https://github.com/me/wiki/blob/main/docs/deploy.md",
    })

    const answer = parts
      .filter((part) => part.type === "text-delta")
      .map((part) => part.delta)
      .join("")
    expect(answer).toBe("Use Docker [1].")

    const prompt = JSON.stringify(model.doStreamCalls[0].prompt)
    expect(prompt).toContain("[1] docs/deploy.md > Deploy")
    expect(prompt).toContain("How do I deploy?")
  })

  it("answers without the model when nothing matches", async () => {
    mocks.POST.mockResolvedValue(respond(200, []))
    const model = answerWith("unused")

    const parts = await chunks(await ask({}))

    expect(parts.find((part) => part.type === "text-delta").delta).toMatch(
      /couldn't find anything/,
    )
    expect(model.doStreamCalls).toHaveLength(0)
  })

  it("reports search failures in the stream", async () => {
    mocks.POST.mockRejectedValue(new TypeError("fetch failed"))

    const parts = await chunks(await ask({}))

    expect(parts.find((part) => part.type === "error").errorText).toBe(
      "Couldn't search your repositories: Could not reach the backend.",
    )
  })
})
