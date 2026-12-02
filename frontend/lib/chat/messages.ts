import type { ChatMessage } from "@/lib/chat/types"

/** All text parts of a message joined together. */
export function messageText(message: ChatMessage): string {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
}

/**
 * The message to show for a failed request. Errors sent in the stream are
 * already readable; HTTP errors arrive as the JSON body the route returned.
 */
export function chatErrorMessage(error: Error): string {
  try {
    const body: unknown = JSON.parse(error.message)

    if (
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
    ) {
      return body.error === "Unauthorized"
        ? "Your session expired. Reload the page to sign in again."
        : body.error
    }
  } catch {
    // Not JSON: a message from the stream.
  }

  return error.message || "Something went wrong while answering. Try again."
}
