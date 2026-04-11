import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { SidebarNav } from "@/components/shared/sidebar-nav"
import { UserMenu } from "@/components/shared/user-menu"
import { BottomNav } from "@/components/shared/bottom-nav"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/login")

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="hidden md:flex w-56 flex-col border-r bg-background">
        <div className="flex h-14 items-center px-4 border-b">
          <span className="font-semibold text-sm">Punta Arena</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNav rol={session.user.rol} />
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex h-14 items-center justify-between border-b px-4">
          <span className="text-sm font-medium text-muted-foreground md:hidden">
            Punta Arena
          </span>
          <div className="ml-auto">
            <UserMenu
              name={session.user.name ?? "Usuario"}
              email={session.user.email ?? ""}
              rol={session.user.rol}
            />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 pb-20 md:pb-6">{children}</main>
      </div>

      <BottomNav rol={session.user.rol} />
    </div>
  )
}
