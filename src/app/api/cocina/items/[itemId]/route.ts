import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { z } from "zod"

const schema = z.object({
  estado: z.enum(["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"]),
})

type Params = { params: Promise<{ itemId: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { itemId } = await params
  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  // Intentar actualizar OrdenItem primero, luego ComandaItem
  const ordenItem = await prisma.ordenItem.findUnique({ where: { id: itemId } })

  if (ordenItem) {
    const updated = await prisma.ordenItem.update({
      where: { id: itemId },
      data: { estado: parsed.data.estado },
      include: { producto: { select: { nombre: true } } },
    })
    return NextResponse.json(updated)
  }

  const comandaItem = await prisma.comandaItem.findUnique({ where: { id: itemId } })
  if (comandaItem) {
    const updated = await prisma.comandaItem.update({
      where: { id: itemId },
      data: { estado: parsed.data.estado },
      include: { producto: { select: { nombre: true } } },
    })
    return NextResponse.json(updated)
  }

  return NextResponse.json({ error: "Item no encontrado" }, { status: 404 })
}
