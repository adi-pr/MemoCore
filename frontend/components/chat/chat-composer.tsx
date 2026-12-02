"use client"

import { ArrowUp, Square } from "lucide-react"
import { useState, type KeyboardEvent } from "react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ChatRepository } from "@/lib/chat/types"

export const ALL_REPOSITORIES = "all"

type ChatComposerProps = {
  repositories: ChatRepository[]
  scope: string
  onScopeChange: (scope: string) => void
  busy: boolean
  onSubmit: (text: string) => void
  onStop: () => void
}

export function ChatComposer({
  repositories,
  scope,
  onScopeChange,
  busy,
  onSubmit,
  onStop,
}: ChatComposerProps) {
  const [text, setText] = useState("")
  const canSend = text.trim().length > 0 && !busy

  function submit() {
    if (!canSend) return
    onSubmit(text.trim())
    setText("")
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <InputGroup>
        <InputGroupTextarea
          aria-label="Question"
          placeholder="Ask about your notes…"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          className="max-h-48 min-h-16"
          autoFocus
        />
        <InputGroupAddon align="block-end">
          <Select value={scope} onValueChange={onScopeChange}>
            <SelectTrigger size="sm" aria-label="Repositories to search">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectGroup>
                <SelectItem value={ALL_REPOSITORIES}>
                  All repositories
                </SelectItem>
              </SelectGroup>
              <SelectSeparator />
              <SelectGroup>
                {repositories.map((repository) => (
                  <SelectItem key={repository.id} value={repository.id}>
                    {repository.fullName}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {busy ? (
            <InputGroupButton
              type="button"
              variant="default"
              size="icon-sm"
              className="ml-auto rounded-full"
              onClick={onStop}
              aria-label="Stop answering"
            >
              <Square />
            </InputGroupButton>
          ) : (
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              className="ml-auto rounded-full"
              disabled={!canSend}
              aria-label="Send"
            >
              <ArrowUp />
            </InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
      <p className="mt-2 px-1 text-xs text-muted-foreground">
        Answers come from your synced repositories. Shift+Enter adds a new line.
      </p>
    </form>
  )
}
