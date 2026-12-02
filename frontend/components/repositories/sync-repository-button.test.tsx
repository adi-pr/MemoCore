import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SyncRepositoryButton } from "@/components/repositories/sync-repository-button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { makeRepository, makeSyncJob } from "@/test/fixtures"

const mocks = vi.hoisted(() => ({ syncRepository: vi.fn() }))

vi.mock("@/lib/repository-actions", () => mocks)

beforeEach(() => {
  vi.clearAllMocks()
})

function renderButton(...args: Parameters<typeof makeRepository>) {
  render(
    <TooltipProvider>
      <SyncRepositoryButton repository={makeRepository(...args)} />
    </TooltipProvider>,
  )
  return screen.getByRole("button", { name: "Sync me/wiki" })
}

describe("SyncRepositoryButton", () => {
  it("queues a sync", async () => {
    mocks.syncRepository.mockResolvedValue({ error: null })
    const button = renderButton()

    await userEvent.click(button)

    expect(mocks.syncRepository).toHaveBeenCalledWith(
      "00000000-0000-0000-0000-000000000001",
    )
  })

  it("announces errors", async () => {
    mocks.syncRepository.mockResolvedValue({
      error: "Could not reach the backend",
    })
    const button = renderButton()

    await userEvent.click(button)

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Could not reach the backend",
      ),
    )
  })

  it("is disabled while a sync is queued or running", () => {
    expect(
      renderButton({ latest_sync_job: makeSyncJob({ status: "running" }) }),
    ).toBeDisabled()
  })

  it("is disabled for inactive repositories", () => {
    expect(renderButton({ is_active: false })).toBeDisabled()
  })
})
