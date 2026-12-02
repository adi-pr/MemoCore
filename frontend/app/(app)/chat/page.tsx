import type { Metadata } from "next"
import Link from "next/link"
import { FolderGit2 } from "lucide-react"
import { Suspense } from "react"

import { Chat } from "@/components/chat/chat"
import { ChatSkeleton } from "@/components/chat/chat-skeleton"
import { RepositoriesError } from "@/components/repositories/repositories-error"
import { PageHeader } from "@/components/shell/page-header"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { api } from "@/lib/api/client"
import { ApiError, unwrap } from "@/lib/api/errors"
import type { Repository } from "@/lib/api/types"
import type { ChatRepository } from "@/lib/chat/types"

export const metadata: Metadata = { title: "Chat · MemoCore" }

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatLoader />
    </Suspense>
  )
}

async function ChatLoader() {
  let repositories: Repository[]

  try {
    repositories = await unwrap(api.GET("/repositories"))
  } catch (error) {
    if (error instanceof ApiError) {
      return (
        <>
          <PageHeader title="Chat" />
          <RepositoriesError message={error.message} />
        </>
      )
    }

    throw error
  }

  // Only what the picker needs crosses to the client.
  const active: ChatRepository[] = repositories
    .filter((repository) => repository.is_active)
    .map((repository) => ({
      id: repository.id,
      name: repository.name,
      fullName: repository.full_name,
    }))

  if (active.length === 0) {
    return (
      <>
        <PageHeader title="Chat" />
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderGit2 />
            </EmptyMedia>
            <EmptyTitle>Add a repository to start asking</EmptyTitle>
            <EmptyDescription>
              Chat answers from the Markdown in your GitHub repositories. Add
              one and let it sync.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/repositories">Go to repositories</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </>
    )
  }

  return <Chat repositories={active} />
}
