"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { LayoutGrid, ChefHat, Package, ShoppingCart, ClipboardList, CreditCard, BarChart2, Users } from "lucide-react"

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

export function BottomNav({ rol }: { rol: string }) {
  const pathname = usePathname()

  const items = navItems.filter((item) => item.roles.includes(rol))

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
      <div className="flex items-stretch">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} />
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
