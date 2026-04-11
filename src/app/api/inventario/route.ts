import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { productoSchema } from "@/lib/validations/inventario"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const productos = await prisma.producto.findMany({
    include: { categoria: { select: { id: true, nombre: true } } },
    orderBy: [{ categoria: { nombre: "asc" } }, { nombre: "asc" }],
  })

  return NextResponse.json(productos)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN"].includes(session.user.rol)) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const body = await req.json()
  const parsed = productoSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const raw = await prisma.producto.create({
    data: parsed.data,
    include: { categoria: { select: { id: true, nombre: true } } },
  })

  return NextResponse.json({ ...raw, precio: raw.precio.toString() }, { status: 201 })
}
