import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

type Params = { params: Promise<{ id: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const { estado } = await req.json()

  if (!["PENDIENTE", "CONFIRMADA", "CANCELADA", "COMPLETADA"].includes(estado)) {
    return NextResponse.json({ error: "Estado no válido" }, { status: 400 })
  }

  const reserva = await prisma.reserva.findUnique({ where: { id }, include: { mesa: true } })
  if (!reserva) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 })

  const updated = await prisma.reserva.update({ where: { id }, data: { estado } })

  // Si se cancela, revisar si quedan otras reservas activas en la mesa
  if (estado === "CANCELADA" || estado === "COMPLETADA") {
    const otrasActivas = await prisma.reserva.count({
      where: { mesaId: reserva.mesaId, estado: { in: ["PENDIENTE", "CONFIRMADA"] }, NOT: { id } },
    })
    if (otrasActivas === 0 && reserva.mesa.estado === "RESERVADA") {
      await prisma.mesa.update({ where: { id: reserva.mesaId }, data: { estado: "LIBRE" } })
    }
  }

  return NextResponse.json(updated)
}
