"use client"

import { RotateCw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function RecheckButton() {
  const router = useRouter()
  const [isChecking, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isChecking}
      onClick={() => startTransition(() => router.refresh())}
    >
      {isChecking ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <RotateCw data-icon="inline-start" />
      )}
      Check again
    </Button>
  )
}
