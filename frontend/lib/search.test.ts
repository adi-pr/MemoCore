import { describe, expect, it } from "vitest"

import type { SearchResult } from "@/lib/api/types"
import { dedupeResults, fileUrl, parseSearchParams } from "@/lib/search"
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

describe("fileUrl", () => {
  it("links to the file on the default branch, escaping each segment", () => {
    expect(
      fileUrl(makeRepository({ default_branch: "release/1.0" }), "docs/a b.md"),
    ).toBe("https://github.com/me/wiki/blob/release/1.0/docs/a%20b.md")
  })
})

describe("parseSearchParams", () => {
  it("reads the trimmed query and repository", () => {
    expect(parseSearchParams({ q: " deploy ", repository: "repo-1" })).toEqual({
      query: "deploy",
      repositoryId: "repo-1",
    })
  })

  it("treats missing values and 'all' as no filter", () => {
    expect(parseSearchParams({})).toEqual({ query: "", repositoryId: null })
    expect(
      parseSearchParams({ q: "x", repository: "all" }).repositoryId,
    ).toBeNull()
  })

  it("ignores repeated parameters", () => {
    expect(parseSearchParams({ q: ["a", "b"] }).query).toBe("")
  })
})
