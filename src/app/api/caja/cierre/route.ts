import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN", "CAJERO"].includes(session.user.rol)) {
    return NextResponse.json({ error: "Prohibido" }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const fechaParam = searchParams.get("fecha")

  const fecha = fechaParam ? new Date(fechaParam) : new Date()
  const inicio = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), 0, 0, 0)
  const fin = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), 23, 59, 59)

  const pagos = await prisma.pago.findMany({
    where: { fecha: { gte: inicio, lte: fin } },
    include: {
      orden: {
        include: {
          mesa: { select: { numero: true } },
          items: { include: { producto: { select: { nombre: true } } } },
        },
      },
    },
    orderBy: { fecha: "desc" },
  })

  const totalVentas = pagos.reduce((sum, p) => sum + Number(p.total), 0)
  const totalDescuentos = pagos.reduce((sum, p) => sum + Number(p.descuento), 0)
  const totalPropinas = pagos.reduce((sum, p) => sum + Number(p.propina), 0)

  const porMetodo = {
    EFECTIVO: pagos.filter((p) => p.metodo === "EFECTIVO").reduce((sum, p) => sum + Number(p.total), 0),
    TARJETA: pagos.filter((p) => p.metodo === "TARJETA").reduce((sum, p) => sum + Number(p.total), 0),
    MIXTO: pagos.filter((p) => p.metodo === "MIXTO").reduce((sum, p) => sum + Number(p.total), 0),
  }

  return NextResponse.json({
    fecha: inicio.toISOString(),
    totalOrdenes: pagos.length,
    totalVentas,
    totalDescuentos,
    totalPropinas,
    porMetodo,
    pagos,
  })
}
