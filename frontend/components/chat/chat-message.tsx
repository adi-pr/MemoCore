"use client"

import { Check, Copy, RotateCcw } from "lucide-react"
import { useState } from "react"

import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning"
import { MessageResponse } from "@/components/ai-elements/message"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { ChatSources } from "@/components/chat/chat-sources"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { Message, MessageContent, MessageFooter } from "@/components/ui/message"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { messageText } from "@/lib/chat/messages"
import type { ChatMessage as ChatMessageType } from "@/lib/chat/types"

type ChatMessageProps = {
  message: ChatMessageType
  /** True while this message is still being written. */
  streaming: boolean
  /** Shown on the latest answer, to ask again. */
  onRegenerate?: () => void
}

export function ChatMessage({
  message,
  streaming,
  onRegenerate,
}: ChatMessageProps) {
  if (message.role === "user") {
    return (
      <Message align="end">
        <MessageContent>
          <Bubble variant="secondary" align="end">
            <BubbleContent className="whitespace-pre-wrap">
              {messageText(message)}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    )
  }

  const text = messageText(message)
  const sources = message.parts.find((part) => part.type === "data-sources")
  const reasoning = message.parts
    .map((part) => (part.type === "reasoning" ? part.text : ""))
    .join("")
  const answering = text.length > 0

  return (
    <Message align="start">
      <MessageContent>
        {reasoning && (
          <Reasoning isStreaming={streaming && !answering}>
            <ReasoningTrigger />
            <ReasoningContent>{reasoning}</ReasoningContent>
          </Reasoning>
        )}
        {answering ? (
          <Bubble variant="ghost">
            <BubbleContent>
              <MessageResponse isAnimating={streaming}>{text}</MessageResponse>
            </BubbleContent>
          </Bubble>
        ) : (
          streaming &&
          !reasoning && (
            <Shimmer className="text-sm">
              {sources ? "Reading your notes…" : "Searching your repositories…"}
            </Shimmer>
          )
        )}
        {sources && sources.data.length > 0 && (
          <ChatSources sources={sources.data} />
        )}
        {answering && !streaming && (
          <MessageFooter className="gap-1 px-0">
            <CopyButton text={text} />
            {onRegenerate && (
              <IconAction label="Ask again" onClick={onRegenerate}>
                <RotateCcw />
              </IconAction>
            )}
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <IconAction label={copied ? "Copied" : "Copy answer"} onClick={copy}>
      {copied ? <Check /> : <Copy />}
    </IconAction>
  )
}

function IconAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
