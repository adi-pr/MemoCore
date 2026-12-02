import type { Metadata } from "next"
import { Suspense } from "react"

import { RecheckButton } from "@/components/settings/recheck-button"
import { ServiceStatusRow } from "@/components/settings/service-status"
import { PageHeader } from "@/components/shell/page-header"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { checkBackend, checkLmStudio } from "@/lib/health"

export const metadata: Metadata = { title: "Settings · MemoCore" }

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-6">
        <Card>
          <CardHeader>
            <CardTitle>Services</CardTitle>
            <CardDescription>
              MemoCore needs both to be running. Addresses come from the
              server&apos;s environment.
            </CardDescription>
            <CardAction>
              <RecheckButton />
            </CardAction>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<ServicesSkeleton />}>
              <Services />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

async function Services() {
  const services = await Promise.all([checkBackend(), checkLmStudio()])

  return (
    <ul className="flex flex-col divide-y">
      {services.map((service) => (
        <ServiceStatusRow key={service.name} service={service} />
      ))}
    </ul>
  )
}

function ServicesSkeleton() {
  return (
    <div
      className="flex flex-col gap-4"
      role="status"
      aria-label="Checking services"
    >
      {Array.from({ length: 2 }, (_, index) => (
        <div key={index} className="flex justify-between gap-4" aria-hidden>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}
