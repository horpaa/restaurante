"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { LayoutGrid, ChefHat, Package, CreditCard, BarChart2, Users } from "lucide-react"

const navItems = [
  { href: "/mesas",     label: "Mesas",     icon: LayoutGrid },
  { href: "/cocina",    label: "Cocina",    icon: ChefHat },
  { href: "/inventario",label: "Inventario",icon: Package },
  { href: "/caja",      label: "Caja",      icon: CreditCard },
  { href: "/reportes",  label: "Reportes",  icon: BarChart2 },
  { href: "/usuarios",  label: "Usuarios",  icon: Users },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
      <div className="flex items-stretch">
        {navItems.map(({ href, label, icon: Icon }) => {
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
