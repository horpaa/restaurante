import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { MovimientoView } from "./movimiento-view"

export default async function MovimientoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/inventario")

  const { id } = await params
  const [raw, movimientosRaw] = await Promise.all([
    prisma.producto.findUnique({
      where: { id },
      select: { id: true, nombre: true, stock: true, stockMinimo: true },
    }),
    prisma.movimiento.findMany({
      where: { productoId: id },
      orderBy: { fecha: "desc" },
      take: 30,
    }),
  ])

  if (!raw) notFound()

  const movimientos = movimientosRaw.map((m) => ({ ...m, fecha: m.fecha.toISOString() }))

  return <MovimientoView producto={raw} movimientosIniciales={movimientos} />
}
