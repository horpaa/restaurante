import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CierreView } from "./cierre-view"

export default async function CierrePage() {
  const session = await auth()
  if (!["ADMIN", "CAJERO"].includes(session?.user.rol ?? "")) redirect("/caja")

  const hoy = new Date()
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0)
  const fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59)

  const pagos = await prisma.pago.findMany({
    where: { fecha: { gte: inicio, lte: fin } },
    include: {
      orden: {
        include: {
          mesa: { select: { numero: true } },
          items: {
            include: { producto: { select: { nombre: true } } },
          },
        },
      },
    },
    orderBy: { fecha: "desc" },
  })

  const data = pagos.map((p) => ({
    ...p,
    subtotal: p.subtotal.toString(),
    descuento: p.descuento.toString(),
    propina: p.propina.toString(),
    total: p.total.toString(),
    cambio: p.cambio.toString(),
    fecha: p.fecha.toISOString(),
    orden: {
      ...p.orden,
      createdAt: p.orden.createdAt.toISOString(),
      updatedAt: p.orden.updatedAt.toISOString(),
      items: p.orden.items.map((i) => ({ ...i, precio: i.precio.toString() })),
    },
  }))

  const totalVentas = pagos.reduce((s, p) => s + Number(p.total), 0)
  const porMetodo = {
    EFECTIVO: pagos.filter((p) => p.metodo === "EFECTIVO").reduce((s, p) => s + Number(p.total), 0),
    TARJETA: pagos.filter((p) => p.metodo === "TARJETA").reduce((s, p) => s + Number(p.total), 0),
    MIXTO: pagos.filter((p) => p.metodo === "MIXTO").reduce((s, p) => s + Number(p.total), 0),
  }

  return (
    <CierreView
      pagos={data}
      fecha={hoy.toISOString()}
      totalVentas={totalVentas}
      porMetodo={porMetodo}
    />
  )
}
