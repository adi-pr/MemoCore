import { render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { SyncHistory } from "@/components/repositories/sync-history"
import { makeSyncJob } from "@/test/fixtures"

const now = new Date("2026-10-04T12:00:00Z")

describe("SyncHistory", () => {
  it("lists each sync with its outcome", () => {
    render(
      <SyncHistory
        now={now}
        jobs={[
          makeSyncJob({ id: "a", status: "running", completed_at: null }),
          makeSyncJob({ id: "b" }),
        ]}
      />,
    )

    const [, running, completed] = screen.getAllByRole("row")

    expect(within(running).getByText("Syncing")).toBeInTheDocument()
    expect(within(completed).getByText("Synced")).toBeInTheDocument()
    expect(within(completed).getByText("2m 0s")).toBeInTheDocument()
    expect(within(completed).getByText("abcdef1")).toBeInTheDocument()
    expect(within(completed).getByText("12 / 12")).toBeInTheDocument()
    expect(within(completed).getByText("40")).toBeInTheDocument()
  })

  it("shows why a sync failed", () => {
    render(
      <SyncHistory
        now={now}
        jobs={[
          makeSyncJob({
            status: "failed",
            error_message: "CalledProcessError: git clone failed",
          }),
        ]}
      />,
    )

    expect(
      screen.getByText("CalledProcessError: git clone failed"),
    ).toBeInTheDocument()
  })

  it("says when the repository has never synced", () => {
    render(<SyncHistory now={now} jobs={[]} />)

    expect(screen.getByText("No syncs yet")).toBeInTheDocument()
    expect(screen.queryByRole("table")).toBeNull()
  })
})
