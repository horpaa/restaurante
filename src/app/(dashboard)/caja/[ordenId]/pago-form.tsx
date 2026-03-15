"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

type Item = { id: string; cantidad: number; precio: string; producto: { nombre: string } }
type Orden = {
  id: string
  mesa: { numero: number }
  usuario: { nombre: string }
  items: Item[]
}

type Metodo = "EFECTIVO" | "TARJETA" | "MIXTO"

const metodos: { key: Metodo; label: string }[] = [
  { key: "EFECTIVO", label: "Efectivo" },
  { key: "TARJETA", label: "Tarjeta" },
  { key: "MIXTO", label: "Mixto" },
]

export function PagoForm({ orden }: { orden: Orden }) {
  const router = useRouter()
  const [metodo, setMetodo] = useState<Metodo>("EFECTIVO")
  const [descuento, setDescuento] = useState(0)
  const [propina, setPropina] = useState(0)
  const [montoEfectivo, setMontoEfectivo] = useState(0)
  const [loading, setLoading] = useState(false)

  const subtotal = useMemo(
    () => orden.items.reduce((sum, i) => sum + Number(i.precio) * i.cantidad, 0),
    [orden.items]
  )
  const total = Math.max(0, subtotal - descuento + propina)
  const cambio = metodo !== "TARJETA" ? Math.max(0, montoEfectivo - total) : 0
  const faltante = metodo === "MIXTO" ? Math.max(0, total - montoEfectivo) : 0

  const handlePagar = async () => {
    if (metodo === "EFECTIVO" && montoEfectivo < total) {
      toast.error("El monto recibido es insuficiente")
      return
    }

    setLoading(true)
    const res = await fetch("/api/caja/pago", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ordenId: orden.id, metodo, descuento, propina, montoEfectivo }),
    })
    const json = await res.json()
    setLoading(false)

    if (!res.ok) { toast.error(json.error ?? "Error al registrar pago"); return }

    toast.success("Pago registrado")
    router.push(`/caja/${orden.id}/comprobante`)
  }

  return (
    <div className="space-y-5">
      {/* Resumen de ítems */}
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-muted/30 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Detalle de consumo
        </div>
        <div className="divide-y">
          {orden.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span>
                <span className="font-medium text-muted-foreground mr-2">{item.cantidad}×</span>
                {item.producto.nombre}
              </span>
              <span className="font-medium">${(Number(item.precio) * item.cantidad).toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Ajustes */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="descuento">Descuento ($)</Label>
          <Input
            id="descuento" type="number" min={0} step="0.01"
            value={descuento || ""}
            onChange={(e) => setDescuento(Number(e.target.value) || 0)}
            placeholder="0.00"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="propina">Propina ($)</Label>
          <Input
            id="propina" type="number" min={0} step="0.01"
            value={propina || ""}
            onChange={(e) => setPropina(Number(e.target.value) || 0)}
            placeholder="0.00"
          />
        </div>
      </div>

      {/* Totales */}
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal</span><span>${subtotal.toFixed(2)}</span>
        </div>
        {descuento > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Descuento</span><span>-${descuento.toFixed(2)}</span>
          </div>
        )}
        {propina > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>Propina</span><span>+${propina.toFixed(2)}</span>
          </div>
        )}
        <Separator />
        <div className="flex justify-between text-base font-bold">
          <span>Total</span><span>${total.toFixed(2)}</span>
        </div>
      </div>

      {/* Método de pago */}
      <div className="space-y-2">
        <Label>Método de pago</Label>
        <div className="flex gap-2">
          {metodos.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMetodo(m.key)}
              className={cn(
                "flex-1 rounded-lg border-2 py-2 text-sm font-medium transition-colors",
                metodo === m.key
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border hover:border-muted-foreground/40"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Campos según método */}
      {(metodo === "EFECTIVO" || metodo === "MIXTO") && (
        <div className="space-y-1">
          <Label htmlFor="efectivo">
            {metodo === "MIXTO" ? "Monto en efectivo" : "Monto recibido"}
          </Label>
          <Input
            id="efectivo" type="number" min={0} step="0.01"
            value={montoEfectivo || ""}
            onChange={(e) => setMontoEfectivo(Number(e.target.value) || 0)}
            placeholder="0.00"
          />
          {metodo === "EFECTIVO" && montoEfectivo > 0 && (
            <p className={cn("text-sm font-medium mt-1", cambio > 0 ? "text-green-600" : "text-destructive")}>
              {cambio > 0 ? `Cambio: $${cambio.toFixed(2)}` : montoEfectivo < total ? `Faltan: $${(total - montoEfectivo).toFixed(2)}` : ""}
            </p>
          )}
          {metodo === "MIXTO" && montoEfectivo > 0 && faltante > 0 && (
            <p className="text-sm text-muted-foreground mt-1">
              Con tarjeta: ${faltante.toFixed(2)}
            </p>
          )}
        </div>
      )}

      {/* Botones */}
      <div className="flex gap-3 pt-2">
        <Button
          onClick={handlePagar}
          disabled={loading}
          className="flex-1"
        >
          {loading ? "Procesando..." : `Confirmar pago $${total.toFixed(2)}`}
        </Button>
        <Button variant="outline" onClick={() => router.push("/caja")}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}
