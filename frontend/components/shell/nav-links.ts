import {
  FolderGit2,
  MessageSquare,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react"

export type NavLink = {
  title: string
  href: string
  icon: LucideIcon
}

export const navLinks: NavLink[] = [
  { title: "Chat", href: "/chat", icon: MessageSquare },
  { title: "Search", href: "/search", icon: Search },
  { title: "Repositories", href: "/repositories", icon: FolderGit2 },
  { title: "Settings", href: "/settings", icon: Settings },
]
