"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { RotateCcw, SquarePen } from "lucide-react"
import { useState } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatMessage } from "@/components/chat/chat-message"
import { PageHeader } from "@/components/shell/page-header"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { chatErrorMessage } from "@/lib/chat/messages"
import type { ChatMessage as ChatMessageType } from "@/lib/chat/types"
import { ALL_REPOSITORIES, type RepositoryOption } from "@/lib/repositories"

// Module-level so it isn't recreated on every render.
const transport = new DefaultChatTransport<ChatMessageType>({
  api: "/api/chat",
})

export function Chat({ repositories }: { repositories: RepositoryOption[] }) {
  const [scope, setScope] = useState(ALL_REPOSITORIES)
  const {
    messages,
    sendMessage,
    regenerate,
    stop,
    status,
    error,
    setMessages,
    clearError,
  } = useChat<ChatMessageType>({ transport })

  const busy = status === "submitted" || status === "streaming"
  const body = { repositoryId: scope === ALL_REPOSITORIES ? null : scope }

  function ask(text: string) {
    void sendMessage({ text }, { body })
  }

  function askAgain() {
    clearError()
    void regenerate({ body })
  }

  function startOver() {
    void stop()
    clearError()
    setMessages([])
  }

  const composer = (
    <ChatComposer
      repositories={repositories}
      scope={scope}
      onScopeChange={setScope}
      busy={busy}
      onSubmit={ask}
      onStop={() => void stop()}
    />
  )

  const last = messages.at(-1)

  return (
    <div className="flex h-svh flex-col">
      <PageHeader
        title="Chat"
        actions={
          messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={startOver}>
              <SquarePen data-icon="inline-start" />
              New chat
            </Button>
          )
        }
      />
      {messages.length === 0 ? (
        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-4 pb-[15vh]">
          <div className="flex flex-col gap-1.5 px-1">
            <h2 className="text-2xl font-semibold tracking-tight text-balance">
              What do you want to look up?
            </h2>
            <p className="text-muted-foreground">
              Questions are answered from{" "}
              {repositories.length === 1
                ? repositories[0].fullName
                : `your ${repositories.length} repositories`}
              , with links to the files used.
            </p>
          </div>
          {composer}
        </div>
      ) : (
        <>
          <MessageScrollerProvider autoScroll>
            <MessageScroller className="flex-1">
              <MessageScrollerViewport>
                <MessageScrollerContent className="mx-auto w-full max-w-3xl px-4 py-6">
                  {messages.map((message) => (
                    <MessageScrollerItem
                      key={message.id}
                      messageId={message.id}
                      scrollAnchor={message.role === "user"}
                    >
                      <ChatMessage
                        message={message}
                        streaming={busy && message === last}
                        onRegenerate={
                          message === last && !busy ? askAgain : undefined
                        }
                      />
                    </MessageScrollerItem>
                  ))}
                  {status === "submitted" && last?.role === "user" && (
                    <MessageScrollerItem messageId="pending">
                      <ChatMessage
                        message={{
                          id: "pending",
                          role: "assistant",
                          parts: [],
                        }}
                        streaming
                      />
                    </MessageScrollerItem>
                  )}
                  {error && (
                    <MessageScrollerItem messageId="error">
                      <Alert variant="destructive">
                        <AlertDescription>
                          {chatErrorMessage(error)}
                        </AlertDescription>
                        <AlertAction>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={askAgain}
                          >
                            <RotateCcw data-icon="inline-start" />
                            Try again
                          </Button>
                        </AlertAction>
                      </Alert>
                    </MessageScrollerItem>
                  )}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton />
            </MessageScroller>
          </MessageScrollerProvider>
          <div className="mx-auto w-full max-w-3xl px-4 pb-4">{composer}</div>
        </>
      )}
    </div>
  )
}
