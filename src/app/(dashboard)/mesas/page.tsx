import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Plus } from "lucide-react"
import { MesaGrid } from "@/components/mesas/mesa-grid"

export default async function MesasPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const mesas = await prisma.mesa.findMany({
    orderBy: { numero: "asc" },
    include: {
      ordenes: {
        where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          estado: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      },
    },
  })

  const data = mesas.map((m) => ({
    ...m,
    ordenes: m.ordenes.map((o) => ({ ...o, createdAt: o.createdAt.toISOString() })),
  }))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Mesas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {data.filter((m) => m.estado === "OCUPADA").length} ocupadas ·{" "}
            {data.filter((m) => m.estado === "LIBRE").length} libres
          </p>
        </div>
        {session.user.rol === "ADMIN" && (
          <Link
            href="/mesas/nueva"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 h-8 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
          >
            <Plus className="h-4 w-4" />
            Nueva mesa
          </Link>
        )}
      </div>
      <MesaGrid initialData={data} />
    </div>
  )
}
