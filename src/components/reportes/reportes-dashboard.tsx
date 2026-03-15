"use client"

import { useState, useEffect, useCallback } from "react"
import { VentasChart } from "./ventas-chart"
import { MetodosChart } from "./metodos-chart"
import { TopProductosChart } from "./top-productos-chart"
import { cn } from "@/lib/utils"
import { Download } from "lucide-react"

type ReporteData = {
  periodo: string
  totalVentas: number
  totalOrdenes: number
  ticketPromedio: number
  totalPropinas: number
  totalDescuentos: number
  ventasPorDia: { fecha: string; total: number }[]
  topProductos: { nombre: string; cantidad: number; ingresos: number }[]
  porMetodo: { metodo: string; total: number; ordenes: number }[]
}

const periodos = [
  { key: "hoy", label: "Hoy" },
  { key: "7d", label: "7 días" },
  { key: "30d", label: "30 días" },
  { key: "mes", label: "Este mes" },
]

function exportCSV(data: ReporteData) {
  const rows = [
    ["Fecha", "Ventas ($)"],
    ...data.ventasPorDia.map((d) => [d.fecha, d.total.toFixed(2)]),
    [],
    ["Producto", "Cantidad", "Ingresos ($)"],
    ...data.topProductos.map((p) => [p.nombre, p.cantidad, p.ingresos.toFixed(2)]),
  ]
  const csv = rows.map((r) => r.join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `reporte-${data.periodo}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function ReportesDashboard({ initialData }: { initialData: ReporteData }) {
  const [data, setData] = useState(initialData)
  const [periodo, setPeriodo] = useState(initialData.periodo)
  const [loading, setLoading] = useState(false)

  const fetchData = useCallback(async (p: string) => {
    setLoading(true)
    const res = await fetch(`/api/reportes?periodo=${p}`)
    if (res.ok) setData(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => {
    if (periodo !== initialData.periodo) fetchData(periodo)
  }, [periodo, initialData.periodo, fetchData])

  const kpis = [
    { label: "Ventas totales", value: `$${data.totalVentas.toFixed(2)}`, highlight: true },
    { label: "Órdenes", value: data.totalOrdenes.toString() },
    { label: "Ticket promedio", value: `$${data.ticketPromedio.toFixed(2)}` },
    { label: "Propinas", value: `$${data.totalPropinas.toFixed(2)}` },
  ]

  return (
    <div className={cn("space-y-6 transition-opacity", loading && "opacity-50")}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {periodos.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriodo(p.key)}
              className={cn(
                "rounded-lg px-3 h-8 text-sm font-medium transition-colors",
                periodo === p.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => exportCSV(data)}
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 h-8 text-sm font-medium hover:bg-muted transition-colors"
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={cn("rounded-xl border p-4", k.highlight && "border-primary/30 bg-primary/5")}
          >
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className={cn("text-2xl font-bold mt-1", k.highlight && "text-primary")}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Gráficas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Ventas por día — ocupa 2 columnas */}
        <div className="lg:col-span-2 rounded-xl border p-4 space-y-3">
          <p className="text-sm font-semibold">Ventas por día</p>
          <VentasChart data={data.ventasPorDia} />
        </div>

        {/* Métodos de pago */}
        <div className="rounded-xl border p-4 space-y-3">
          <p className="text-sm font-semibold">Por método de pago</p>
          <MetodosChart data={data.porMetodo} />
          <div className="space-y-1.5 pt-1">
            {data.porMetodo.map((m) => (
              <div key={m.metodo} className="flex justify-between text-xs text-muted-foreground">
                <span>{m.metodo === "EFECTIVO" ? "Efectivo" : m.metodo === "TARJETA" ? "Tarjeta" : "Mixto"}</span>
                <span className="font-medium text-foreground">${m.total.toFixed(2)} · {m.ordenes} ord.</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top productos */}
      <div className="rounded-xl border p-4 space-y-3">
        <p className="text-sm font-semibold">Productos más vendidos (top 10)</p>
        {data.topProductos.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">Sin datos para el periodo seleccionado</p>
        ) : (
          <>
            <TopProductosChart data={data.topProductos} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-1.5 font-medium">#</th>
                    <th className="text-left py-1.5 font-medium">Producto</th>
                    <th className="text-right py-1.5 font-medium">Vendidos</th>
                    <th className="text-right py-1.5 font-medium">Ingresos</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProductos.map((p, i) => (
                    <tr key={p.nombre} className="border-b last:border-0">
                      <td className="py-1.5 text-muted-foreground">{i + 1}</td>
                      <td className="py-1.5 font-medium">{p.nombre}</td>
                      <td className="py-1.5 text-right">{p.cantidad}</td>
                      <td className="py-1.5 text-right">${p.ingresos.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
