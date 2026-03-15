"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutGrid,
  ChefHat,
  Package,
  CreditCard,
  BarChart2,
  Users,
} from "lucide-react"

const navItems = [
  { href: "/mesas", label: "Mesas", icon: LayoutGrid },
  { href: "/cocina", label: "Cocina", icon: ChefHat },
  { href: "/inventario", label: "Inventario", icon: Package },
  { href: "/caja", label: "Caja", icon: CreditCard },
  { href: "/reportes", label: "Reportes", icon: BarChart2 },
  { href: "/usuarios", label: "Usuarios", icon: Users },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav className="space-y-1">
      {navItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith(href)
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  )
}
