import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { reservaSchema } from "@/lib/validations/reserva"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const reservas = await prisma.reserva.findMany({
    where: { estado: { in: ["PENDIENTE", "CONFIRMADA"] } },
    include: { mesa: { select: { numero: true } } },
    orderBy: { fecha: "asc" },
  })

  return NextResponse.json(reservas)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const body = await req.json()
  const parsed = reservaSchema.safeParse({ ...body, personas: Number(body.personas) })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { mesaId, cliente, fecha, personas, nota } = parsed.data

  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } })
  if (!mesa) return NextResponse.json({ error: "Mesa no encontrada" }, { status: 404 })
  if (mesa.estado === "OCUPADA") return NextResponse.json({ error: "La mesa está ocupada" }, { status: 409 })

  const [reserva] = await prisma.$transaction([
    prisma.reserva.create({
      data: { mesaId, cliente, fecha: new Date(fecha), personas, nota },
      include: { mesa: { select: { numero: true } } },
    }),
    prisma.mesa.update({ where: { id: mesaId }, data: { estado: "RESERVADA" } }),
  ])

  return NextResponse.json(reserva, { status: 201 })
}
