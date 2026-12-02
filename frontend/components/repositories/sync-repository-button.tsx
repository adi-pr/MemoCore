"use client"

import { CircleAlert, RefreshCw } from "lucide-react"
import { useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { Repository } from "@/lib/api/types"
import { isSyncing } from "@/lib/repositories"
import { syncRepository } from "@/lib/repository-actions"
import { cn } from "@/lib/utils"

export function SyncRepositoryButton({
  repository,
}: {
  repository: Repository
}) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const syncing = isSyncing(repository)
  const disabled = !repository.is_active || syncing || isPending

  function sync() {
    setError(null)
    startTransition(async () => {
      const result = await syncRepository(repository.id)
      setError(result.error)
    })
  }

  const hint = !repository.is_active
    ? "Reactivate to sync"
    : syncing
      ? "Sync in progress"
      : (error ?? "Sync now")

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Wrapped so the tooltip still shows while the button is disabled. */}
          <span tabIndex={disabled ? 0 : undefined}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Sync ${repository.full_name}`}
              disabled={disabled}
              onClick={sync}
              className={cn(error && "text-destructive")}
            >
              {error ? (
                <CircleAlert />
              ) : (
                <RefreshCw className={cn(isPending && "animate-spin")} />
              )}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>{hint}</TooltipContent>
      </Tooltip>
      <span role="status" className="sr-only">
        {error}
      </span>
    </>
  )
}
