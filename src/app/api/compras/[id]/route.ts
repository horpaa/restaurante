import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const compra = await prisma.compra.findUnique({
    where: { id },
    include: {
      items: {
        include: { producto: { select: { id: true, nombre: true } } },
      },
    },
  })

  if (!compra) return NextResponse.json({ error: "No encontrada" }, { status: 404 })

  return NextResponse.json({
    ...compra,
    total: compra.total.toString(),
    fecha: compra.fecha.toISOString(),
    items: compra.items.map((i) => ({
      ...i,
      precioUnit: i.precioUnit.toString(),
      subtotal: i.subtotal.toString(),
    })),
  })
}
