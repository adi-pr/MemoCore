import { ExternalLink } from "lucide-react"

import { SyncStatusBadge } from "@/components/repositories/sync-status"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { Repository } from "@/lib/api/types"
import { formatDateTime, formatRelativeTime, shortSha } from "@/lib/format"
import { githubUrl } from "@/lib/repositories"

type RepositoryOverviewProps = {
  repository: Repository
  now?: Date
}

export function RepositoryOverview({
  repository,
  now,
}: RepositoryOverviewProps) {
  const job = repository.latest_sync_job
  const lastSynced =
    job?.status === "completed" ? (job.completed_at ?? job.created_at) : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {repository.name}
          {!repository.is_active && <Badge variant="outline">Inactive</Badge>}
        </CardTitle>
        <CardDescription>
          <a
            href={githubUrl(repository)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-foreground hover:underline"
          >
            {repository.full_name}
            <ExternalLink className="size-3" aria-hidden />
            <span className="sr-only">(opens GitHub)</span>
          </a>
        </CardDescription>
        <CardAction>
          <SyncStatusBadge job={job} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <Detail label="Branch">{repository.default_branch}</Detail>
          <Detail label="Commit">
            {job?.commit_sha ? (
              <span className="font-mono">{shortSha(job.commit_sha)}</span>
            ) : (
              "—"
            )}
          </Detail>
          <Detail label="Last synced">
            {lastSynced ? (
              <time dateTime={lastSynced} title={formatDateTime(lastSynced)}>
                {formatRelativeTime(lastSynced, now)}
              </time>
            ) : (
              "Never"
            )}
          </Detail>
          <Detail label="Indexed">
            {job?.status === "completed"
              ? `${job.files_processed} files, ${job.chunks_created} chunks`
              : "—"}
          </Detail>
        </dl>
        {job?.status === "running" && <SyncProgress job={job} />}
      </CardContent>
    </Card>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

function SyncProgress({
  job,
}: {
  job: NonNullable<Repository["latest_sync_job"]>
}) {
  const total = job.files_discovered
  const value = total > 0 ? Math.round((job.files_processed / total) * 100) : 0

  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between text-muted-foreground">
        <span>{total > 0 ? "Processing files" : "Discovering files…"}</span>
        {total > 0 && (
          <span className="tabular-nums">
            {job.files_processed} of {total}
          </span>
        )}
      </div>
      <Progress value={value} aria-label="Sync progress" />
    </div>
  )
}
