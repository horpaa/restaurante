import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

function getRangoFechas(periodo: string): { inicio: Date; fin: Date } {
  const fin = new Date()
  fin.setHours(23, 59, 59, 999)
  const inicio = new Date()

  if (periodo === "hoy") {
    inicio.setHours(0, 0, 0, 0)
  } else if (periodo === "7d") {
    inicio.setDate(inicio.getDate() - 6)
    inicio.setHours(0, 0, 0, 0)
  } else if (periodo === "30d") {
    inicio.setDate(inicio.getDate() - 29)
    inicio.setHours(0, 0, 0, 0)
  } else if (periodo === "mes") {
    inicio.setDate(1)
    inicio.setHours(0, 0, 0, 0)
  } else {
    inicio.setDate(inicio.getDate() - 6)
    inicio.setHours(0, 0, 0, 0)
  }

  return { inicio, fin }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN", "CAJERO"].includes(session.user.rol)) {
    return NextResponse.json({ error: "Prohibido" }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const periodo = searchParams.get("periodo") ?? "7d"
  const { inicio, fin } = getRangoFechas(periodo)

  const pagos = await prisma.pago.findMany({
    where: { fecha: { gte: inicio, lte: fin } },
    include: {
      orden: {
        include: {
          items: {
            include: { producto: { select: { nombre: true, categoriaId: true } } },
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

  // Ventas por día
  const ventasPorDiaMap = new Map<string, number>()
  for (const pago of pagos) {
    const dia = pago.fecha.toISOString().slice(0, 10)
    ventasPorDiaMap.set(dia, (ventasPorDiaMap.get(dia) ?? 0) + Number(pago.total))
  }

  // Generar todos los días del rango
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
      const entry = productoMap.get(item.productoId) ?? {
        nombre: item.producto.nombre,
        cantidad: 0,
        ingresos: 0,
      }
      entry.cantidad += item.cantidad
      entry.ingresos += Number(item.precio) * item.cantidad
      productoMap.set(item.productoId, entry)
    }
  }
  const topProductos = Array.from(productoMap.values())
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 10)

  // Por método de pago
  const metodoMap = new Map<string, { total: number; ordenes: number }>()
  for (const pago of pagos) {
    const entry = metodoMap.get(pago.metodo) ?? { total: 0, ordenes: 0 }
    entry.total += Number(pago.total)
    entry.ordenes += 1
    metodoMap.set(pago.metodo, entry)
  }
  const porMetodo = Array.from(metodoMap.entries()).map(([metodo, data]) => ({
    metodo,
    ...data,
  }))

  return NextResponse.json({
    periodo,
    inicio: inicio.toISOString(),
    fin: fin.toISOString(),
    totalVentas,
    totalOrdenes,
    ticketPromedio,
    totalPropinas,
    totalDescuentos,
    ventasPorDia,
    topProductos,
    porMetodo,
  })
}
