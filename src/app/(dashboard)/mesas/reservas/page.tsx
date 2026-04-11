import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Plus, CalendarClock } from "lucide-react"
import { ReservasList } from "@/components/mesas/reservas-list"

export default async function ReservasPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const reservas = await prisma.reserva.findMany({
    where: { estado: { in: ["PENDIENTE", "CONFIRMADA"] } },
    include: { mesa: { select: { numero: true } } },
    orderBy: { fecha: "asc" },
  })

  const data = reservas.map((r) => ({
    ...r,
    fecha: r.fecha.toISOString(),
  }))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Reservas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {data.length} reserva{data.length !== 1 ? "s" : ""} activa{data.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/mesas"
            className="text-sm text-muted-foreground hover:text-foreground">
            ← Mesas
          </Link>
          <Link href="/mesas/reservas/nueva"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 h-8 text-sm font-medium text-primary-foreground hover:bg-primary/80">
            <Plus className="h-4 w-4" />
            Nueva reserva
          </Link>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-16 text-center">
          <CalendarClock className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">No hay reservas activas</p>
          <Link href="/mesas/reservas/nueva"
            className="text-sm text-primary hover:text-primary/70 font-medium">
            Crear primera reserva
          </Link>
        </div>
      ) : (
        <ReservasList reservas={data} />
      )}
    </div>
  )
}
