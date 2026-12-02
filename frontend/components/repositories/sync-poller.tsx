"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

const INTERVAL_MS = 3000

/** Re-renders the page every few seconds while `active`, to show sync progress. */
export function SyncPoller({ active }: { active: boolean }) {
  const router = useRouter()

  useEffect(() => {
    if (!active) return

    const id = setInterval(() => router.refresh(), INTERVAL_MS)
    return () => clearInterval(id)
  }, [active, router])

  return null
}
