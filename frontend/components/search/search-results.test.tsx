import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SearchResults } from "@/components/search/search-results"
import { makeRepository } from "@/test/fixtures"

const mocks = vi.hoisted(() => ({ POST: vi.fn() }))

vi.mock("@/lib/api/client", () => ({ api: { POST: mocks.POST } }))
// Markdown rendering is Streamdown's job; plain text is enough here.
vi.mock("@/components/ai-elements/message", () => ({
  MessageResponse: ({ children }: { children: string }) => <p>{children}</p>,
}))

const REPOSITORY_ID = "00000000-0000-0000-0000-000000000001"

const result = {
  chunk_id: "chunk-1",
  document_id: "doc-1",
  repository_id: REPOSITORY_ID,
  repository_version_id: "v1",
  file_path: "docs/deploy.md",
  heading_path: "Deploy > Docker",
  content: "Run docker compose up.",
  similarity: 0.757,
}

function respond(status: number, body: unknown) {
  const response = new Response(JSON.stringify(body), { status })
  return status < 400 ? { data: body, response } : { error: body, response }
}

async function renderResults(repositoryId: string | null = null) {
  render(
    await SearchResults({
      query: "deploy",
      repositoryId,
      repositories: [makeRepository()],
    }),
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("SearchResults", () => {
  it("searches the chosen repository", async () => {
    mocks.POST.mockResolvedValue(respond(200, []))

    await renderResults(REPOSITORY_ID)

    expect(mocks.POST).toHaveBeenCalledWith("/search", {
      body: { query: "deploy", top_k: 20, repository_id: REPOSITORY_ID },
    })
  })

  it("shows each passage once, linked to its file", async () => {
    mocks.POST.mockResolvedValue(
      respond(200, [
        result,
        { ...result, chunk_id: "old", repository_version_id: "v0" },
      ]),
    )

    await renderResults()

    expect(screen.getAllByRole("listitem")).toHaveLength(1)
    expect(
      screen.getByRole("link", { name: /docs\/deploy\.md/ }),
    ).toHaveAttribute(
      "href",
      "https://github.com/me/wiki/blob/main/docs/deploy.md",
    )
    expect(screen.getByText("Deploy > Docker")).toBeInTheDocument()
    expect(screen.getByText("Run docker compose up.")).toBeInTheDocument()
    expect(screen.getByText("0.76")).toBeInTheDocument()
  })

  it("says when nothing matches", async () => {
    mocks.POST.mockResolvedValue(respond(200, []))

    await renderResults()

    expect(screen.getByText("No matches")).toBeInTheDocument()
  })

  it("shows backend errors", async () => {
    mocks.POST.mockResolvedValue(
      respond(500, { detail: "Search failed: boom" }),
    )

    await renderResults()

    expect(screen.getByRole("alert")).toHaveTextContent("Search failed: boom")
  })
})
