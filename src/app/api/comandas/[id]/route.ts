import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { z } from "zod"

type Params = { params: Promise<{ id: string }> }

const updateSchema = z.object({
  estado: z.enum(["PENDIENTE", "ASIGNADA", "EN_PROCESO", "LISTA", "ENTREGADA", "CANCELADA"]).optional(),
  meseroId: z.string().nullable().optional(),
})

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN", "MESERO"].includes(session.user.rol))
    return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const data: Record<string, unknown> = {}
  if (parsed.data.estado !== undefined) data.estado = parsed.data.estado
  if (parsed.data.meseroId !== undefined) {
    data.meseroId = parsed.data.meseroId
    if (parsed.data.meseroId && !parsed.data.estado) data.estado = "ASIGNADA"
  }

  const comanda = await prisma.comanda.update({
    where: { id },
    data,
    include: {
      items: { include: { producto: { select: { nombre: true, imagen: true } } } },
      mesero: { select: { id: true, nombre: true } },
    },
  })

  return NextResponse.json({
    ...comanda,
    total: comanda.total.toString(),
    createdAt: comanda.createdAt.toISOString(),
    updatedAt: comanda.updatedAt.toISOString(),
    items: comanda.items.map((i) => ({ ...i, precio: i.precio.toString() })),
  })
}
