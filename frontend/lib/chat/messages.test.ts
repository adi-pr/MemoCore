import { describe, expect, it } from "vitest"

import { chatErrorMessage, messageText } from "@/lib/chat/messages"

describe("messageText", () => {
  it("joins text parts and skips the rest", () => {
    expect(
      messageText({
        id: "1",
        role: "assistant",
        parts: [
          { type: "reasoning", text: "thinking", state: "done" },
          { type: "text", text: "Hello " },
          { type: "data-sources", id: "sources", data: [] },
          { type: "text", text: "there" },
        ],
      }),
    ).toBe("Hello there")
  })
})

describe("chatErrorMessage", () => {
  it("reads the error from a JSON response", () => {
    expect(chatErrorMessage(new Error('{"error":"Invalid request"}'))).toBe(
      "Invalid request",
    )
  })

  it("asks to sign in again when the session expired", () => {
    expect(chatErrorMessage(new Error('{"error":"Unauthorized"}'))).toMatch(
      /session expired/,
    )
  })

  it("passes stream errors through", () => {
    expect(chatErrorMessage(new Error("Couldn't reach LM Studio."))).toBe(
      "Couldn't reach LM Studio.",
    )
  })
})
