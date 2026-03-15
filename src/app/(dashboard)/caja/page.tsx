import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { CajaOrdenesView } from "./caja-ordenes-view"

export default async function CajaPage({
  searchParams,
}: {
  searchParams: Promise<{ ordenId?: string }>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const { ordenId } = await searchParams
  if (ordenId) redirect(`/caja/${ordenId}`)

  const ordenes = await prisma.orden.findMany({
    where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] }, pago: null },
    include: {
      mesa: { select: { numero: true } },
      usuario: { select: { nombre: true } },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  const data = ordenes.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  }))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Caja</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {data.length} orden{data.length !== 1 ? "es" : ""} pendiente{data.length !== 1 ? "s" : ""} de cobro
          </p>
        </div>
        <Link
          href="/caja/cierre"
          className="inline-flex items-center rounded-lg border px-3 h-8 text-sm font-medium hover:bg-muted transition-colors"
        >
          Cierre del día
        </Link>
      </div>
      <CajaOrdenesView initialData={data} />
    </div>
  )
}
