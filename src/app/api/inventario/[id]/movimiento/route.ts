import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { movimientoSchema } from "@/lib/validations/inventario"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const movimientos = await prisma.movimiento.findMany({
    where: { productoId: id },
    orderBy: { fecha: "desc" },
    take: 50,
  })

  return NextResponse.json(movimientos)
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id: productoId } = await params
  const body = await req.json()
  const parsed = movimientoSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { tipo, cantidad, nota } = parsed.data

  const producto = await prisma.producto.findUnique({ where: { id: productoId }, select: { stock: true } })
  if (!producto) return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })

  // Calcular nuevo stock
  let nuevoStock = producto.stock
  if (tipo === "ENTRADA") nuevoStock += cantidad
  else if (tipo === "SALIDA") nuevoStock = Math.max(0, nuevoStock - cantidad)
  else if (tipo === "AJUSTE") nuevoStock = cantidad // ajuste = stock absoluto

  const [movimiento] = await prisma.$transaction([
    prisma.movimiento.create({ data: { productoId, tipo, cantidad, nota } }),
    prisma.producto.update({ where: { id: productoId }, data: { stock: nuevoStock } }),
  ])

  return NextResponse.json({ movimiento, stockActual: nuevoStock }, { status: 201 })
}
