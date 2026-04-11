"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutGrid,
  ChefHat,
  Package,
  ShoppingCart,
  ClipboardList,
  CreditCard,
  BarChart2,
  Users,
} from "lucide-react"

const navItems = [
  { href: "/mesas",      label: "Mesas",      icon: LayoutGrid,    roles: ["ADMIN","CAJERO","MESERO"] },
  { href: "/cocina",     label: "Preparación", icon: ChefHat,       roles: ["ADMIN","COCINERO","BARTENDER","COCTEL"] },
  { href: "/inventario", label: "Inventario", icon: Package,       roles: ["ADMIN","CAJERO"] },
  { href: "/compras",    label: "Compras",    icon: ShoppingCart,  roles: ["ADMIN"] },
  { href: "/comandas",   label: "Comandas",   icon: ClipboardList, roles: ["ADMIN","MESERO"] },
  { href: "/caja",       label: "Caja",       icon: CreditCard,    roles: ["ADMIN","CAJERO"] },
  { href: "/reportes",   label: "Reportes",   icon: BarChart2,     roles: ["ADMIN"] },
  { href: "/usuarios",   label: "Usuarios",   icon: Users,         roles: ["ADMIN"] },
]

export function SidebarNav({ rol }: { rol: string }) {
  const pathname = usePathname()

  const items = navItems.filter((item) => item.roles.includes(rol))

  return (
    <nav className="space-y-1">
      {items.map(({ href, label, icon: Icon }) => (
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
