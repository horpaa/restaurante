"use client"

import { useRouter } from "next/navigation"
import { Printer, ArrowLeft } from "lucide-react"

type Item = { id: string; cantidad: number; precio: string; producto: { nombre: string } }
type ComprobanteData = {
  orden: {
    id: string
    mesa: { numero: number }
    usuario: { nombre: string }
    createdAt: string
    items: Item[]
  }
  pago: {
    metodo: string
    subtotal: string
    descuento: string
    propina: string
    total: string
    cambio: string
    fecha: string
  }
}

const metodoLabel: Record<string, string> = {
  EFECTIVO:      "Efectivo",
  TARJETA:       "Tarjeta",
  TRANSFERENCIA: "Transferencia",
  MIXTO:         "Mixto",
}

function formatFecha(iso: string) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso))
}

export function ComprobanteView({ data: { orden, pago } }: { data: ComprobanteData }) {
  const router = useRouter()

  return (
    <div className="max-w-sm mx-auto space-y-4">
      {/* Controles (no se imprimen) */}
      <div className="flex gap-2 print:hidden">
        <button
          onClick={() => router.push("/mesas")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a mesas
        </button>
        <button
          onClick={() => window.print()}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border px-3 h-8 text-sm font-medium hover:bg-muted"
        >
          <Printer className="h-4 w-4" />
          Imprimir
        </button>
      </div>

      {/* Comprobante */}
      <div className="border rounded-xl p-5 space-y-4 font-mono text-sm print:border-none print:shadow-none">
        {/* Encabezado */}
        <div className="text-center space-y-0.5">
          <p className="text-lg font-bold">RESTAURANTE</p>
          <p className="text-muted-foreground text-xs">{formatFecha(pago.fecha)}</p>
          <p className="text-muted-foreground text-xs">Mesa {orden.mesa.numero} · {orden.usuario.nombre}</p>
        </div>

        <div className="border-t border-dashed" />

        {/* Items */}
        <div className="space-y-1">
          {orden.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-2">
              <span className="flex-1 truncate">
                {item.cantidad}× {item.producto.nombre}
              </span>
              <span className="shrink-0">
                ${(Number(item.precio) * item.cantidad).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-dashed" />

        {/* Totales */}
        <div className="space-y-1">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>${Number(pago.subtotal).toFixed(2)}</span>
          </div>
          {Number(pago.descuento) > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>Descuento</span>
              <span>-${Number(pago.descuento).toFixed(2)}</span>
            </div>
          )}
          {Number(pago.propina) > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>Propina</span>
              <span>+${Number(pago.propina).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base pt-1">
            <span>TOTAL</span>
            <span>${Number(pago.total).toFixed(2)}</span>
          </div>
        </div>

        <div className="border-t border-dashed" />

        {/* Pago */}
        <div className="space-y-1 text-muted-foreground">
          <div className="flex justify-between">
            <span>Método</span>
            <span>{metodoLabel[pago.metodo] ?? pago.metodo}</span>
          </div>
          {Number(pago.cambio) > 0 && (
            <div className="flex justify-between">
              <span>Cambio</span>
              <span>${Number(pago.cambio).toFixed(2)}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed" />
        <p className="text-center text-xs text-muted-foreground">¡Gracias por su visita!</p>
      </div>
    </div>
  )
}
