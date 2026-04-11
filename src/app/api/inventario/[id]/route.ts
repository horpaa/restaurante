import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { productoSchema } from "@/lib/validations/inventario"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const producto = await prisma.producto.findUnique({
    where: { id },
    include: { categoria: { select: { id: true, nombre: true } } },
  })

  if (!producto) return NextResponse.json({ error: "No encontrado" }, { status: 404 })
  return NextResponse.json(producto)
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN"].includes(session.user.rol)) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const parsed = productoSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const raw = await prisma.producto.update({
    where: { id },
    data: parsed.data,
    include: { categoria: { select: { id: true, nombre: true } } },
  })

  return NextResponse.json({ ...raw, precio: raw.precio.toString() })
}
