import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const orden = await prisma.orden.findUnique({
    where: { id },
    include: {
      mesa: { select: { id: true, numero: true, capacidad: true } },
      usuario: { select: { nombre: true } },
      items: {
        include: { producto: { select: { id: true, nombre: true } } },
        orderBy: { id: "asc" },
      },
    },
  })

  if (!orden) return NextResponse.json({ error: "No encontrada" }, { status: 404 })
  return NextResponse.json(orden)
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const { estado } = await req.json()

  const orden = await prisma.orden.findUnique({ where: { id }, select: { id: true, mesaId: true, estado: true } })
  if (!orden) return NextResponse.json({ error: "No encontrada" }, { status: 404 })

  const updates: Parameters<typeof prisma.orden.update>[0]["data"] = { estado }

  // Si se cancela o cierra, liberar mesa
  if (estado === "CANCELADA" || estado === "CERRADA") {
    await prisma.$transaction([
      prisma.orden.update({ where: { id }, data: updates }),
      prisma.mesa.update({ where: { id: orden.mesaId }, data: { estado: "LIBRE" } }),
    ])
  } else {
    await prisma.orden.update({ where: { id }, data: updates })
  }

  const updated = await prisma.orden.findUnique({
    where: { id },
    include: {
      mesa: { select: { id: true, numero: true, capacidad: true } },
      usuario: { select: { nombre: true } },
      items: { include: { producto: { select: { id: true, nombre: true } } }, orderBy: { id: "asc" } },
    },
  })

  return NextResponse.json(updated)
}
