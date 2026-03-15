import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ReportesDashboard } from "@/components/reportes/reportes-dashboard"

export default async function ReportesPage() {
  const session = await auth()
  if (!["ADMIN", "CAJERO"].includes(session?.user.rol ?? "")) redirect("/mesas")

  // Últimos 7 días por defecto
  const fin = new Date()
  fin.setHours(23, 59, 59, 999)
  const inicio = new Date()
  inicio.setDate(inicio.getDate() - 6)
  inicio.setHours(0, 0, 0, 0)

  const pagos = await prisma.pago.findMany({
    where: { fecha: { gte: inicio, lte: fin } },
    include: {
      orden: {
        include: {
          items: {
            include: { producto: { select: { nombre: true } } },
          },
        },
      },
    },
    orderBy: { fecha: "asc" },
  })

  // KPIs
  const totalVentas = pagos.reduce((s, p) => s + Number(p.total), 0)
  const totalOrdenes = pagos.length
  const ticketPromedio = totalOrdenes > 0 ? totalVentas / totalOrdenes : 0
  const totalPropinas = pagos.reduce((s, p) => s + Number(p.propina), 0)
  const totalDescuentos = pagos.reduce((s, p) => s + Number(p.descuento), 0)

  // Ventas por día (rellenar días sin ventas)
  const ventasPorDiaMap = new Map<string, number>()
  for (const pago of pagos) {
    const dia = pago.fecha.toISOString().slice(0, 10)
    ventasPorDiaMap.set(dia, (ventasPorDiaMap.get(dia) ?? 0) + Number(pago.total))
  }
  const ventasPorDia: { fecha: string; total: number }[] = []
  const cursor = new Date(inicio)
  while (cursor <= fin) {
    const key = cursor.toISOString().slice(0, 10)
    ventasPorDia.push({ fecha: key, total: ventasPorDiaMap.get(key) ?? 0 })
    cursor.setDate(cursor.getDate() + 1)
  }

  // Top productos
  const productoMap = new Map<string, { nombre: string; cantidad: number; ingresos: number }>()
  for (const pago of pagos) {
    for (const item of pago.orden.items) {
      const entry = productoMap.get(item.productoId) ?? { nombre: item.producto.nombre, cantidad: 0, ingresos: 0 }
      entry.cantidad += item.cantidad
      entry.ingresos += Number(item.precio) * item.cantidad
      productoMap.set(item.productoId, entry)
    }
  }
  const topProductos = Array.from(productoMap.values()).sort((a, b) => b.cantidad - a.cantidad).slice(0, 10)

  // Por método
  const metodoMap = new Map<string, { total: number; ordenes: number }>()
  for (const pago of pagos) {
    const entry = metodoMap.get(pago.metodo) ?? { total: 0, ordenes: 0 }
    entry.total += Number(pago.total)
    entry.ordenes += 1
    metodoMap.set(pago.metodo, entry)
  }
  const porMetodo = Array.from(metodoMap.entries()).map(([metodo, d]) => ({ metodo, ...d }))

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Reportes</h1>
      <ReportesDashboard
        initialData={{
          periodo: "7d",
          totalVentas,
          totalOrdenes,
          ticketPromedio,
          totalPropinas,
          totalDescuentos,
          ventasPorDia,
          topProductos,
          porMetodo,
        }}
      />
    </div>
  )
}
