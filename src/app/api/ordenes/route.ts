import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const ordenes = await prisma.orden.findMany({
    where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] } },
    include: {
      mesa: { select: { numero: true } },
      usuario: { select: { nombre: true } },
      items: { include: { producto: { select: { nombre: true } } } },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(ordenes)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const body = await req.json()
  const { mesaId } = body

  if (!mesaId) return NextResponse.json({ error: "mesaId requerido" }, { status: 400 })

  const mesa = await prisma.mesa.findUnique({ where: { id: mesaId } })
  if (!mesa) return NextResponse.json({ error: "Mesa no encontrada" }, { status: 404 })
  if (mesa.estado === "OCUPADA") return NextResponse.json({ error: "Mesa ya tiene una orden activa" }, { status: 409 })

  const [orden] = await prisma.$transaction([
    prisma.orden.create({
      data: { mesaId, usuarioId: session.user.id },
      include: { items: true, usuario: { select: { nombre: true } } },
    }),
    prisma.mesa.update({ where: { id: mesaId }, data: { estado: "OCUPADA" } }),
  ])

  return NextResponse.json(orden, { status: 201 })
}
