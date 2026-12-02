import { History } from "lucide-react"
import { Fragment } from "react"

import { SyncStatusBadge } from "@/components/repositories/sync-status"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { SyncJob } from "@/lib/api/types"
import {
  formatDateTime,
  formatDuration,
  formatRelativeTime,
  shortSha,
} from "@/lib/format"
import { cn } from "@/lib/utils"

type SyncHistoryProps = {
  jobs: SyncJob[]
  now?: Date
}

/** Every sync of a repository, newest first. */
export function SyncHistory({ jobs, now }: SyncHistoryProps) {
  if (jobs.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <History />
          </EmptyMedia>
          <EmptyTitle>No syncs yet</EmptyTitle>
          <EmptyDescription>
            Sync the repository to index its Markdown.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Status</TableHead>
          <TableHead>Queued</TableHead>
          <TableHead>Duration</TableHead>
          <TableHead>Commit</TableHead>
          <TableHead className="text-right">Files</TableHead>
          <TableHead className="text-right">Chunks</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <Fragment key={job.id}>
            <TableRow className={cn(job.error_message && "border-b-0")}>
              <TableCell>
                <SyncStatusBadge job={job} />
              </TableCell>
              <TableCell>
                <time
                  dateTime={job.created_at}
                  title={formatDateTime(job.created_at)}
                >
                  {formatRelativeTime(job.created_at, now)}
                </time>
              </TableCell>
              <TableCell className="tabular-nums">
                {job.started_at && job.completed_at
                  ? formatDuration(job.started_at, job.completed_at)
                  : "—"}
              </TableCell>
              <TableCell className="font-mono text-xs">
                {job.commit_sha ? shortSha(job.commit_sha) : "—"}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {job.files_discovered > 0
                  ? `${job.files_processed} / ${job.files_discovered}`
                  : "—"}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {job.chunks_created}
              </TableCell>
            </TableRow>
            {job.error_message && (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="pt-0 font-mono text-xs whitespace-pre-wrap text-destructive"
                >
                  {job.error_message}
                </TableCell>
              </TableRow>
            )}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  )
}
