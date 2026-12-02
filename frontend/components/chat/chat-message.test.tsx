import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ChatMessage } from "@/components/chat/chat-message"
import { TooltipProvider } from "@/components/ui/tooltip"
import type {
  ChatMessage as ChatMessageType,
  ChatSource,
} from "@/lib/chat/types"

const source: ChatSource = {
  index: 1,
  chunkId: "chunk-1",
  repositoryId: "repo-1",
  repositoryName: "me/wiki",
  filePath: "docs/deploy.md",
  headingPath: "Deploy > Docker",
  url: "https://github.com/me/wiki/blob/main/docs/deploy.md",
  snippet: "Run docker compose up.",
}

function answer(parts: ChatMessageType["parts"]): ChatMessageType {
  return { id: "a1", role: "assistant", parts }
}

function renderMessage(props: Parameters<typeof ChatMessage>[0]) {
  render(
    <TooltipProvider>
      <ChatMessage {...props} />
    </TooltipProvider>,
  )
}

describe("ChatMessage", () => {
  it("shows the user's question", () => {
    renderMessage({
      message: {
        id: "u1",
        role: "user",
        parts: [{ type: "text", text: "Hi?" }],
      },
      streaming: false,
    })

    expect(screen.getByText("Hi?")).toBeInTheDocument()
  })

  it("shows search progress before the answer starts", () => {
    renderMessage({ message: answer([]), streaming: true })

    expect(screen.getByText("Searching your repositories…")).toBeInTheDocument()
  })

  it("lists the sources with links to GitHub", async () => {
    renderMessage({
      message: answer([
        { type: "data-sources", id: "sources", data: [source] },
        { type: "text", text: "Use Docker [1].", state: "done" },
      ]),
      streaming: false,
    })

    await userEvent.click(screen.getByRole("button", { name: /1 source/ }))

    expect(
      screen.getByRole("link", { name: /docs\/deploy\.md/ }),
    ).toHaveAttribute("href", source.url)
    expect(screen.getByText("Deploy > Docker")).toBeInTheDocument()
  })

  it("offers to ask again on the latest answer", async () => {
    const onRegenerate = vi.fn()
    renderMessage({
      message: answer([{ type: "text", text: "Done.", state: "done" }]),
      streaming: false,
      onRegenerate,
    })

    await userEvent.click(screen.getByRole("button", { name: "Ask again" }))

    expect(onRegenerate).toHaveBeenCalled()
  })

  it("hides actions while the answer is streaming", () => {
    renderMessage({
      message: answer([{ type: "text", text: "Partial", state: "streaming" }]),
      streaming: true,
      onRegenerate: vi.fn(),
    })

    expect(screen.queryByRole("button", { name: "Copy answer" })).toBeNull()
  })
})
