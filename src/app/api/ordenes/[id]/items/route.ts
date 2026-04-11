import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { addItemSchema } from "@/lib/validations/orden"

type Params = { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id: ordenId } = await params
  const body = await req.json()
  const parsed = addItemSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { productoId, cantidad, nota, cuenta } = parsed.data

  const orden = await prisma.orden.findUnique({ where: { id: ordenId }, select: { id: true, estado: true } })
  if (!orden) return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 })
  if (orden.estado === "CERRADA" || orden.estado === "CANCELADA") {
    return NextResponse.json({ error: "La orden ya no acepta cambios" }, { status: 400 })
  }

  const producto = await prisma.producto.findUnique({
    where: { id: productoId },
    select: { id: true, precio: true, activo: true, stock: true, nombre: true },
  })
  if (!producto || !producto.activo) return NextResponse.json({ error: "Producto no disponible" }, { status: 400 })

  // Misma cuenta + mismo producto → sumar; diferente cuenta → nuevo item
  const existente = await prisma.ordenItem.findFirst({ where: { ordenId, productoId, cuenta } })
  const cantidadTotal = (existente?.cantidad ?? 0) + cantidad

  if (producto.stock < cantidad) {
    return NextResponse.json(
      { error: `Stock insuficiente. Disponible: ${producto.stock}` },
      { status: 409 }
    )
  }

  const [item] = await prisma.$transaction([
    // Crear o actualizar item
    existente
      ? prisma.ordenItem.update({
          where: { id: existente.id },
          data: { cantidad: cantidadTotal },
          include: { producto: { select: { id: true, nombre: true } } },
        })
      : prisma.ordenItem.create({
          data: { ordenId, productoId, cantidad, precio: producto.precio, nota, cuenta },
          include: { producto: { select: { id: true, nombre: true } } },
        }),

    // Descontar stock
    prisma.producto.update({
      where: { id: productoId },
      data: { stock: { decrement: cantidad } },
    }),

    // Registrar movimiento
    prisma.movimiento.create({
      data: {
        productoId,
        tipo: "SALIDA",
        cantidad,
        nota: `Venta – orden ${ordenId}`,
      },
    }),

    // Actualizar estado de la orden si estaba ABIERTA
    ...(orden.estado === "ABIERTA"
      ? [prisma.orden.update({ where: { id: ordenId }, data: { estado: "EN_PROCESO" } })]
      : []),
  ])

  return NextResponse.json(item, { status: 201 })
}
