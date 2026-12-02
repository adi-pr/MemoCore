"use client"

import { ChevronDown, FileText } from "lucide-react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { ChatSource } from "@/lib/chat/types"
import { cn } from "@/lib/utils"

export function ChatSources({ sources }: { sources: ChatSource[] }) {
  return (
    <Collapsible className="group/sources text-sm">
      <CollapsibleTrigger className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        {sources.length === 1 ? "1 source" : `${sources.length} sources`}
        <ChevronDown
          className="size-3.5 transition-transform group-data-[state=open]/sources:rotate-180"
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="mt-2 flex flex-col gap-1">
          {sources.map((source) => (
            <li key={source.chunkId}>
              <SourceItem source={source} />
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  )
}

function SourceItem({ source }: { source: ChatSource }) {
  const body = (
    <>
      <span className="w-5 shrink-0 pt-px text-right font-mono text-xs text-muted-foreground tabular-nums">
        {source.index}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5 font-medium">
          <FileText
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span className="truncate">{source.filePath}</span>
        </span>
        {source.headingPath && (
          <span className="truncate text-xs text-muted-foreground">
            {source.headingPath}
          </span>
        )}
        <span className="line-clamp-2 text-xs text-muted-foreground">
          {source.snippet}
        </span>
        {source.repositoryName && (
          <span className="text-xs text-muted-foreground">
            {source.repositoryName}
          </span>
        )}
      </span>
    </>
  )

  const className = "flex gap-2 rounded-lg px-2 py-1.5"

  return source.url ? (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        className,
        "outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
      )}
    >
      {body}
      <span className="sr-only">(opens GitHub)</span>
    </a>
  ) : (
    <div className={className}>{body}</div>
  )
}
