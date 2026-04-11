import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { mesaSchema } from "@/lib/validations/mesa"
import { Prisma } from "@prisma/client"

type Params = { params: Promise<{ id: string }> }

const mesaInclude = {
  mesero: { select: { id: true, nombre: true } },
  mesasSecundarias: { select: { id: true, numero: true, capacidad: true } },
  mesaPrincipal: { select: { id: true, numero: true } },
  ordenes: {
    where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] as Prisma.EnumEstadoOrdenFilter["in"] } },
    orderBy: { createdAt: "desc" as const },
    take: 1,
    include: {
      items: {
        include: { producto: { select: { id: true, nombre: true } } },
        orderBy: { id: "asc" as const },
      },
    },
  },
  reservas: {
    where: { estado: { in: ["PENDIENTE", "CONFIRMADA"] as Prisma.EnumEstadoReservaFilter["in"] } },
    orderBy: { fecha: "asc" as const },
  },
} satisfies Prisma.MesaInclude

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const mesa = await prisma.mesa.findUnique({ where: { id }, include: mesaInclude })

  if (!mesa) return NextResponse.json({ error: "No encontrada" }, { status: 404 })
  return NextResponse.json(mesa)
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const parsed = mesaSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const numeroUsado = await prisma.mesa.findFirst({ where: { numero: parsed.data.numero, NOT: { id } } })
  if (numeroUsado) return NextResponse.json({ error: "Ya existe una mesa con ese número" }, { status: 409 })

  const mesa = await prisma.mesa.update({ where: { id }, data: parsed.data })
  return NextResponse.json(mesa)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params

  const ordenActiva = await prisma.orden.count({
    where: { mesaId: id, estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] } },
  })
  if (ordenActiva > 0) {
    return NextResponse.json({ error: "La mesa tiene una orden activa, ciérrala antes de eliminarla" }, { status: 409 })
  }

  const reservaActiva = await prisma.reserva.count({
    where: { mesaId: id, estado: { in: ["PENDIENTE", "CONFIRMADA"] } },
  })
  if (reservaActiva > 0) {
    return NextResponse.json({ error: "La mesa tiene reservas activas, cancélalas antes de eliminarla" }, { status: 409 })
  }

  // Desunir mesas secundarias antes de borrar
  await prisma.mesa.updateMany({
    where: { mesaPrincipalId: id },
    data: { mesaPrincipalId: null, estado: "LIBRE" },
  })

  await prisma.mesa.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}

// PATCH solo capacidad (admin)
export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const { capacidad } = await req.json()

  if (!capacidad || !Number.isInteger(capacidad) || capacidad < 1) {
    return NextResponse.json({ error: "Capacidad debe ser un número entero >= 1" }, { status: 400 })
  }

  const mesa = await prisma.mesa.update({ where: { id }, data: { capacidad } })
  return NextResponse.json(mesa)
}
