import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { compraSchema } from "@/lib/validations/compra"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const compras = await prisma.compra.findMany({
    include: {
      items: {
        include: { producto: { select: { nombre: true } } },
      },
    },
    orderBy: { fecha: "desc" },
  })

  const data = compras.map((c) => ({
    ...c,
    total: c.total.toString(),
    fecha: c.fecha.toISOString(),
    items: c.items.map((i) => ({
      ...i,
      precioUnit: i.precioUnit.toString(),
      subtotal: i.subtotal.toString(),
    })),
  }))

  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const body = await req.json()
  const parsed = compraSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { proveedor, nota, items } = parsed.data

  const total = items.reduce((sum, i) => sum + i.cantidad * i.precioUnit, 0)

  const compra = await prisma.$transaction(async (tx) => {
    const nuevaCompra = await tx.compra.create({
      data: {
        proveedor,
        nota,
        total,
        items: {
          create: items.map((i) => ({
            productoId: i.productoId,
            cantidad: i.cantidad,
            precioUnit: i.precioUnit,
            subtotal: i.cantidad * i.precioUnit,
          })),
        },
      },
      include: {
        items: { include: { producto: { select: { nombre: true } } } },
      },
    })

    // Actualizar stock y crear movimientos por cada item
    for (const item of items) {
      const producto = await tx.producto.findUnique({
        where: { id: item.productoId },
        select: { stock: true },
      })
      if (!producto) continue

      const nuevoStock = producto.stock + item.cantidad

      await tx.producto.update({
        where: { id: item.productoId },
        data: { stock: nuevoStock },
      })

      await tx.movimiento.create({
        data: {
          productoId: item.productoId,
          tipo: "ENTRADA",
          cantidad: item.cantidad,
          nota: `Compra${proveedor ? ` — ${proveedor}` : ""}`,
        },
      })
    }

    return nuevaCompra
  })

  const response = {
    ...compra,
    total: compra.total.toString(),
    fecha: compra.fecha.toISOString(),
    items: compra.items.map((i) => ({
      ...i,
      precioUnit: i.precioUnit.toString(),
      subtotal: i.subtotal.toString(),
    })),
  }

  return NextResponse.json(response, { status: 201 })
}
