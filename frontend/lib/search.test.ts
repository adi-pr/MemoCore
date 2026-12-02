import { describe, expect, it } from "vitest"

import type { SearchResult } from "@/lib/api/types"
import { dedupeResults } from "@/lib/search"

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
