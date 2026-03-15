import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { updateItemSchema } from "@/lib/validations/orden"

type Params = { params: Promise<{ id: string; itemId: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { itemId } = await params
  const body = await req.json()
  const parsed = updateItemSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { cantidad, nota } = parsed.data

  const itemActual = await prisma.ordenItem.findUnique({
    where: { id: itemId },
    select: { cantidad: true, productoId: true, ordenId: true },
  })
  if (!itemActual) return NextResponse.json({ error: "Item no encontrado" }, { status: 404 })

  const delta = cantidad - itemActual.cantidad

  if (cantidad === 0) {
    await prisma.$transaction([
      prisma.ordenItem.delete({ where: { id: itemId } }),
      prisma.producto.update({
        where: { id: itemActual.productoId },
        data: { stock: { increment: itemActual.cantidad } },
      }),
      prisma.movimiento.create({
        data: {
          productoId: itemActual.productoId,
          tipo: "ENTRADA",
          cantidad: itemActual.cantidad,
          nota: `Cancelación de ítem – orden ${itemActual.ordenId}`,
        },
      }),
    ])
    return NextResponse.json({ deleted: true })
  }

  if (delta > 0) {
    const producto = await prisma.producto.findUnique({
      where: { id: itemActual.productoId },
      select: { stock: true },
    })
    if (!producto || producto.stock < delta) {
      return NextResponse.json(
        { error: `Stock insuficiente. Disponible: ${producto?.stock ?? 0}` },
        { status: 409 }
      )
    }
  }

  const item = await prisma.ordenItem.update({
    where: { id: itemId },
    data: { cantidad, ...(nota !== undefined ? { nota } : {}) },
    include: { producto: { select: { id: true, nombre: true } } },
  })

  if (delta !== 0) {
    await prisma.$transaction([
      prisma.producto.update({
        where: { id: itemActual.productoId },
        data: {
          stock: delta > 0 ? { decrement: delta } : { increment: -delta },
        },
      }),
      prisma.movimiento.create({
        data: {
          productoId: itemActual.productoId,
          tipo: delta > 0 ? "SALIDA" : "ENTRADA",
          cantidad: Math.abs(delta),
          nota: `Ajuste de ítem – orden ${itemActual.ordenId}`,
        },
      }),
    ])
  }

  return NextResponse.json(item)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { itemId } = await params

  const item = await prisma.ordenItem.findUnique({
    where: { id: itemId },
    select: { cantidad: true, productoId: true, ordenId: true },
  })
  if (!item) return NextResponse.json({ error: "Item no encontrado" }, { status: 404 })

  await prisma.$transaction([
    prisma.ordenItem.delete({ where: { id: itemId } }),
    prisma.producto.update({
      where: { id: item.productoId },
      data: { stock: { increment: item.cantidad } },
    }),
    prisma.movimiento.create({
      data: {
        productoId: item.productoId,
        tipo: "ENTRADA",
        cantidad: item.cantidad,
        nota: `Cancelación de ítem – orden ${item.ordenId}`,
      },
    }),
  ])

  return NextResponse.json({ ok: true })
}
