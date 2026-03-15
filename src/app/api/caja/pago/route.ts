import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { pagoSchema } from "@/lib/validations/pago"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN", "CAJERO"].includes(session.user.rol)) {
    return NextResponse.json({ error: "Solo cajeros y admins pueden registrar pagos" }, { status: 403 })
  }

  const body = await req.json()
  const parsed = pagoSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { ordenId, metodo, descuento, propina, montoEfectivo } = parsed.data

  const orden = await prisma.orden.findUnique({
    where: { id: ordenId },
    include: { items: true, pago: true },
  })
  if (!orden) return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 })
  if (orden.pago) return NextResponse.json({ error: "Esta orden ya fue pagada" }, { status: 409 })

  const subtotal = orden.items.reduce(
    (sum, item) => sum + Number(item.precio) * item.cantidad,
    0
  )
  const total = Math.max(0, subtotal - descuento + propina)
  const cambio = metodo === "EFECTIVO" ? Math.max(0, montoEfectivo - total) : 0

  const [pago] = await prisma.$transaction([
    prisma.pago.create({
      data: { ordenId, metodo, subtotal, descuento, propina, total, cambio },
    }),
    prisma.orden.update({ where: { id: ordenId }, data: { estado: "CERRADA" } }),
    prisma.mesa.update({ where: { id: orden.mesaId }, data: { estado: "LIBRE" } }),
  ])

  return NextResponse.json({ pago, total, cambio }, { status: 201 })
}
