import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ALL_REPOSITORIES } from "@/lib/repositories"

function renderComposer(
  props: Partial<Parameters<typeof ChatComposer>[0]> = {},
) {
  const handlers = {
    onSubmit: vi.fn(),
    onStop: vi.fn(),
    onScopeChange: vi.fn(),
  }
  render(
    <ChatComposer
      repositories={[{ id: "repo-1", fullName: "me/wiki" }]}
      scope={ALL_REPOSITORIES}
      busy={false}
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe("ChatComposer", () => {
  it("sends the trimmed question on Enter and clears the box", async () => {
    const { onSubmit } = renderComposer()
    const box = screen.getByRole("textbox", { name: "Question" })

    await userEvent.type(box, "  how do I deploy?  {Enter}")

    expect(onSubmit).toHaveBeenCalledWith("how do I deploy?")
    expect(box).toHaveValue("")
  })

  it("adds a new line on Shift+Enter", async () => {
    const { onSubmit } = renderComposer()
    const box = screen.getByRole("textbox", { name: "Question" })

    await userEvent.type(box, "one{Shift>}{Enter}{/Shift}two")

    expect(onSubmit).not.toHaveBeenCalled()
    expect(box).toHaveValue("one\ntwo")
  })

  it("can't send an empty question", () => {
    renderComposer()

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled()
  })

  it("offers to stop while answering", async () => {
    const { onStop, onSubmit } = renderComposer({ busy: true })

    await userEvent.type(screen.getByRole("textbox"), "next{Enter}")
    await userEvent.click(
      screen.getByRole("button", { name: "Stop answering" }),
    )

    expect(onStop).toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("shows the search scope", () => {
    renderComposer()

    expect(
      screen.getByRole("combobox", { name: "Repositories to search" }),
    ).toHaveTextContent("All repositories")
  })
})
