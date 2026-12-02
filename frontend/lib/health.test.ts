import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { checkBackend, checkLmStudio } from "@/lib/health"

const mocks = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock("@/lib/api/client", () => ({ api: { GET: mocks.GET } }))

const fetchMock = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("checkBackend", () => {
  it("is online when health reports ok", async () => {
    mocks.GET.mockResolvedValue({
      data: { status: "ok" },
      response: new Response(null, { status: 200 }),
    })

    expect(await checkBackend()).toMatchObject({
      name: "Backend",
      url: "http://backend.test",
      state: "online",
    })
  })

  it("is offline when unreachable", async () => {
    mocks.GET.mockRejectedValue(new TypeError("fetch failed"))

    expect((await checkBackend()).state).toBe("offline")
  })

  it("needs attention on an error status", async () => {
    mocks.GET.mockResolvedValue({
      error: {},
      response: new Response(null, { status: 503 }),
    })

    expect(await checkBackend()).toMatchObject({
      state: "degraded",
      detail: "Health check returned 503.",
    })
  })
})

describe("checkLmStudio", () => {
  function models(ids: string[]) {
    fetchMock.mockResolvedValue(
      Response.json({ data: ids.map((id) => ({ id })) }),
    )
  }

  it("is online when the configured model is available", async () => {
    models(["test-model", "other"])

    expect(await checkLmStudio()).toMatchObject({
      state: "online",
      detail: "test-model is available.",
    })
    expect(fetchMock).toHaveBeenCalledWith(
      "http://lmstudio.test/v1/models",
      expect.objectContaining({ cache: "no-store" }),
    )
  })

  it("needs attention when the model isn't available", async () => {
    models(["other"])

    expect(await checkLmStudio()).toMatchObject({
      state: "degraded",
      detail: expect.stringContaining("test-model isn't available"),
    })
  })

  it("is offline when unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"))

    expect((await checkLmStudio()).state).toBe("offline")
  })
})
