import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { ReservaForm } from "@/components/mesas/reserva-form"

export default async function NuevaReservaPage({
  searchParams,
}: {
  searchParams: Promise<{ mesaId?: string }>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const { mesaId } = await searchParams

  const mesas = await prisma.mesa.findMany({
    where: { estado: { in: ["LIBRE", "RESERVADA"] } },
    select: { id: true, numero: true, capacidad: true },
    orderBy: { numero: "asc" },
  })

  return (
    <div className="max-w-md">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/mesas/reservas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Reservas
        </Link>
        <h1 className="text-2xl font-bold">Nueva reserva</h1>
      </div>
      <ReservaForm mesas={mesas} mesaIdInicial={mesaId} />
    </div>
  )
}
