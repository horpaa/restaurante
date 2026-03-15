"use client"

import { useRouter } from "next/navigation"
import { Printer, ArrowLeft } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type PagoItem = {
  id: string
  metodo: string
  total: string
  descuento: string
  propina: string
  cambio: string
  fecha: string
  orden: { mesa: { numero: number }; items: { cantidad: number; producto: { nombre: string } }[] }
}

const metodoLabel: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  MIXTO: "Mixto",
}

function formatFecha(iso: string) {
  return new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
}

function formatFechaLarga(iso: string) {
  return new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso))
}

export function CierreView({
  pagos, fecha, totalVentas, porMetodo,
}: {
  pagos: PagoItem[]
  fecha: string
  totalVentas: number
  porMetodo: { EFECTIVO: number; TARJETA: number; MIXTO: number }
}) {
  const router = useRouter()
  const totalPropinas = pagos.reduce((s, p) => s + Number(p.propina), 0)
  const totalDescuentos = pagos.reduce((s, p) => s + Number(p.descuento), 0)

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3 print:hidden">
        <button
          onClick={() => router.push("/caja")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </button>
        <button
          onClick={() => window.print()}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border px-3 h-8 text-sm font-medium hover:bg-muted"
        >
          <Printer className="h-4 w-4" />
          Imprimir
        </button>
      </div>

      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-bold">Cierre del día</h1>
        <p className="text-sm text-muted-foreground capitalize">{formatFechaLarga(fecha)}</p>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Ventas totales", value: `$${totalVentas.toFixed(2)}`, highlight: true },
          { label: "Órdenes", value: pagos.length.toString() },
          { label: "Propinas", value: `$${totalPropinas.toFixed(2)}` },
          { label: "Descuentos", value: `$${totalDescuentos.toFixed(2)}` },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border p-4 ${s.highlight ? "border-primary/30 bg-primary/5" : ""}`}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className={`text-xl font-bold mt-0.5 ${s.highlight ? "text-primary" : ""}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Por método */}
      <div className="rounded-xl border p-4 space-y-2">
        <p className="text-sm font-semibold">Por método de pago</p>
        {Object.entries(porMetodo).map(([m, total]) => (
          total > 0 && (
            <div key={m} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{metodoLabel[m]}</span>
              <span className="font-medium">${total.toFixed(2)}</span>
            </div>
          )
        ))}
      </div>

      {/* Detalle de órdenes */}
      {pagos.length > 0 && (
        <div>
          <p className="text-sm font-semibold mb-2">Detalle de órdenes</p>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Mesa</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagos.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-muted-foreground">{formatFecha(p.fecha)}</TableCell>
                    <TableCell className="font-medium">Mesa {p.orden.mesa.numero}</TableCell>
                    <TableCell>{metodoLabel[p.metodo]}</TableCell>
                    <TableCell className="text-right font-medium">${Number(p.total).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {pagos.length === 0 && (
        <p className="text-center text-muted-foreground py-8">No hay ventas registradas hoy</p>
      )}
    </div>
  )
}
