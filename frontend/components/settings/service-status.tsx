import {
  CircleAlert,
  CircleCheck,
  CircleX,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { ServiceStatus } from "@/lib/health"

const STATE: Record<
  ServiceStatus["state"],
  {
    label: string
    icon: LucideIcon
    variant: "outline" | "secondary" | "destructive"
  }
> = {
  online: { label: "Online", icon: CircleCheck, variant: "outline" },
  degraded: {
    label: "Needs attention",
    icon: CircleAlert,
    variant: "secondary",
  },
  offline: { label: "Offline", icon: CircleX, variant: "destructive" },
}

export function ServiceStatusRow({ service }: { service: ServiceStatus }) {
  const { label, icon: Icon, variant } = STATE[service.state]

  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium">{service.name}</span>
        <span className="truncate font-mono text-xs text-muted-foreground">
          {service.url}
        </span>
        <span className="text-sm text-muted-foreground">{service.detail}</span>
      </div>
      <Badge variant={variant} className="shrink-0">
        <Icon aria-hidden />
        {label}
      </Badge>
    </li>
  )
}
