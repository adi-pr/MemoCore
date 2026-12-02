import { describe, expect, it } from "vitest"

import {
  githubUrl,
  isSyncing,
  sortRepositories,
  toRepositoryOptions,
} from "@/lib/repositories"
import { makeRepository, makeSyncJob } from "@/test/fixtures"

describe("githubUrl", () => {
  it("links to the repository on GitHub", () => {
    expect(githubUrl({ full_name: "me/wiki" })).toBe(
      "https://github.com/me/wiki",
    )
  })
})

describe("sortRepositories", () => {
  it("puts active repositories first and keeps their order", () => {
    const sorted = sortRepositories([
      makeRepository({ id: "a", is_active: false }),
      makeRepository({ id: "b" }),
      makeRepository({ id: "c", is_active: false }),
      makeRepository({ id: "d" }),
    ])

    expect(sorted.map((repository) => repository.id)).toEqual([
      "b",
      "d",
      "a",
      "c",
    ])
  })
})

describe("isSyncing", () => {
  it("is true only while a sync is queued or running", () => {
    const withStatus = (
      status: "pending" | "running" | "completed" | "failed",
    ) => isSyncing(makeRepository({ latest_sync_job: makeSyncJob({ status }) }))

    expect(withStatus("pending")).toBe(true)
    expect(withStatus("running")).toBe(true)
    expect(withStatus("completed")).toBe(false)
    expect(withStatus("failed")).toBe(false)
    expect(isSyncing(makeRepository({ latest_sync_job: null }))).toBe(false)
  })
})

describe("toRepositoryOptions", () => {
  it("offers active repositories only", () => {
    expect(
      toRepositoryOptions([
        makeRepository({ id: "a" }),
        makeRepository({ id: "b", is_active: false }),
      ]),
    ).toEqual([{ id: "a", fullName: "me/wiki" }])
  })
})
