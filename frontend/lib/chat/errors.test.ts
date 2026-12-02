import { APICallError } from "ai"
import { describe, expect, it } from "vitest"

import { ApiError } from "@/lib/api/errors"
import { describeChatError, searchError } from "@/lib/chat/errors"

function apiCallError(statusCode?: number) {
  return new APICallError({
    message: "failed",
    url: "http://lmstudio.test/v1/chat/completions",
    requestBodyValues: {},
    statusCode,
  })
}

describe("describeChatError", () => {
  it("explains search failures", () => {
    const error = searchError(new ApiError(null, "Could not reach the backend"))

    expect(describeChatError(error, "model")).toBe(
      "Couldn't search your repositories: Could not reach the backend.",
    )
  })

  it("explains an unreachable LM Studio", () => {
    expect(describeChatError(apiCallError(), "model")).toMatch(
      /Couldn't reach LM Studio/,
    )
  })

  it("names the model when LM Studio rejects the request", () => {
    expect(describeChatError(apiCallError(404), "gpt-oss")).toBe(
      "LM Studio couldn't answer (404). Check that gpt-oss is loaded.",
    )
  })

  it("keeps other errors generic", () => {
    expect(
      describeChatError(new Error("secret detail"), "model"),
    ).not.toContain("secret")
  })
})
