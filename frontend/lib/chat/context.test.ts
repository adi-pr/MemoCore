import { describe, expect, it } from "vitest"

import type { SearchResult } from "@/lib/api/types"
import {
  buildInstructions,
  dedupeResults,
  latestUserText,
  toSources,
} from "@/lib/chat/context"
import type { ChatMessage } from "@/lib/chat/types"
import { makeRepository } from "@/test/fixtures"

function result(overrides: Partial<SearchResult> = {}): SearchResult {
  return {
    chunk_id: "chunk-1",
    document_id: "doc-1",
    repository_id: "00000000-0000-0000-0000-000000000001",
    repository_version_id: "version-1",
    file_path: "docs/deploy guide.md",
    heading_path: "Deploy > Docker",
    content: "Run docker compose up.",
    similarity: 0.9,
    ...overrides,
  }
}

describe("latestUserText", () => {
  it("returns the newest user question", () => {
    const messages: ChatMessage[] = [
      { id: "1", role: "user", parts: [{ type: "text", text: "first" }] },
      { id: "2", role: "assistant", parts: [{ type: "text", text: "answer" }] },
      {
        id: "3",
        role: "user",
        parts: [
          { type: "text", text: " how do I " },
          { type: "text", text: "deploy? " },
        ],
      },
    ]

    expect(latestUserText(messages)).toBe("how do I deploy?")
  })

  it("is empty without a user message", () => {
    expect(latestUserText([])).toBe("")
  })
})

describe("toSources", () => {
  it("numbers results and links them to the file on GitHub", () => {
    const [source] = toSources([result()], [makeRepository()])

    expect(source).toEqual({
      index: 1,
      chunkId: "chunk-1",
      repositoryId: "00000000-0000-0000-0000-000000000001",
      repositoryName: "me/wiki",
      filePath: "docs/deploy guide.md",
      headingPath: "Deploy > Docker",
      url: "https://github.com/me/wiki/blob/main/docs/deploy%20guide.md",
      snippet: "Run docker compose up.",
    })
  })

  it("leaves the link out for unknown repositories", () => {
    const [source] = toSources([result({ repository_id: "other" })], [])

    expect(source.url).toBeNull()
    expect(source.repositoryName).toBeNull()
  })

  it("shortens long content into a one-line snippet", () => {
    const [source] = toSources(
      [result({ content: `# Title\n\n${"word ".repeat(100)}` })],
      [],
    )

    expect(source.snippet).not.toContain("\n")
    expect(source.snippet.length).toBeLessThanOrEqual(241)
    expect(source.snippet.endsWith("…")).toBe(true)
  })
})

describe("buildInstructions", () => {
  it("numbers each source with its location", () => {
    const instructions = buildInstructions([
      result(),
      result({ file_path: "README.md", heading_path: null, content: "Hi" }),
    ])

    expect(instructions).toContain(
      "[1] docs/deploy guide.md > Deploy > Docker\nRun docker compose up.",
    )
    expect(instructions).toContain("[2] README.md\nHi")
    expect(instructions).toMatch(/cite/i)
  })
})

describe("dedupeResults", () => {
  it("keeps the first copy of a chunk repeated across commits", () => {
    const results = dedupeResults(
      [
        result({ chunk_id: "new" }),
        result({ chunk_id: "old", repository_version_id: "v0" }),
        result({ chunk_id: "other", content: "Something else." }),
      ],
      6,
    )

    expect(results.map((item) => item.chunk_id)).toEqual(["new", "other"])
  })

  it("stops at the limit", () => {
    const results = dedupeResults(
      [
        result({ content: "a" }),
        result({ content: "b" }),
        result({ content: "c" }),
      ],
      2,
    )

    expect(results).toHaveLength(2)
  })
})
