"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useCocinaStore, type CocinaOrden, type EstadoItem } from "@/store/useCocinaStore"
import { cn } from "@/lib/utils"
import { Clock, ChevronRight, ShoppingBag } from "lucide-react"

const ESTADOS: EstadoItem[] = ["PENDIENTE", "EN_PREPARACION", "LISTO"]

const estadoCfg: Record<EstadoItem, { label: string; bg: string; next?: string }> = {
  PENDIENTE:       { label: "Pendiente",   bg: "bg-yellow-100 text-yellow-800 border-yellow-200", next: "EN_PREPARACION" },
  EN_PREPARACION:  { label: "Preparando",  bg: "bg-blue-100 text-blue-800 border-blue-200",       next: "LISTO" },
  LISTO:           { label: "Listo",       bg: "bg-green-100 text-green-800 border-green-200",    next: undefined },
  ENTREGADO:       { label: "Entregado",   bg: "bg-gray-100 text-gray-500 border-gray-200",       next: undefined },
}

const cardBorder: Record<EstadoItem, string> = {
  PENDIENTE:      "border-l-yellow-400",
  EN_PREPARACION: "border-l-blue-400",
  LISTO:          "border-l-green-400",
  ENTREGADO:      "border-l-gray-300",
}

function tiempoTranscurrido(fecha: string) {
  const mins = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000)
  if (mins < 1) return "< 1 min"
  if (mins === 1) return "1 min"
  return `${mins} min`
}

function prioridadBorder(createdAt: string) {
  const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000)
  if (mins >= 15) return "border-l-red-500"
  if (mins >= 8) return "border-l-orange-400"
  return null
}

export function ComandaCard({ orden }: { orden: CocinaOrden }) {
  const { updateItemEstado } = useCocinaStore()
  const [loading, setLoading] = useState<string | null>(null)

  // Estado dominante de la comanda (el más atrasado)
  const dominante: EstadoItem = orden.items.some((i) => i.estado === "PENDIENTE")
    ? "PENDIENTE"
    : orden.items.some((i) => i.estado === "EN_PREPARACION")
    ? "EN_PREPARACION"
    : "LISTO"

  const prioridad = prioridadBorder(orden.createdAt)
  const borderClass = prioridad ?? cardBorder[dominante]

  const avanzarEstado = async (itemId: string, estadoActual: EstadoItem) => {
    const siguiente = estadoCfg[estadoActual].next as EstadoItem | undefined
    if (!siguiente) return

    setLoading(itemId)
    const res = await fetch(`/api/cocina/items/${itemId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: siguiente }),
    })
    if (res.ok) {
      updateItemEstado(itemId, siguiente)
    } else {
      toast.error("Error al actualizar")
    }
    setLoading(null)
  }

  const marcarTodosListos = async () => {
    const pendientes = orden.items.filter((i) => i.estado !== "LISTO")
    for (const item of pendientes) {
      setLoading(item.id)
      const res = await fetch(`/api/cocina/items/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "LISTO" }),
      })
      if (res.ok) updateItemEstado(item.id, "LISTO")
    }
    setLoading(null)
    const label = orden.mesa ? `Mesa ${orden.mesa.numero}` : orden.comanda?.nombre ?? "Comanda"
    toast.success(`${label} lista`)
  }

  return (
    <div className={cn("rounded-xl border-2 border-l-4 bg-card shadow-sm overflow-hidden", borderClass)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          {orden.mesa ? (
            <span className="text-lg font-bold">Mesa {orden.mesa.numero}</span>
          ) : (
            <span className="flex items-center gap-1.5 text-lg font-bold">
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
              {orden.comanda?.nombre ?? "Comanda"}
              {orden.comanda?.tipo === "PARA_LLEVAR" && (
                <span className="text-xs font-normal text-muted-foreground">· Para llevar</span>
              )}
              {orden.comanda?.mesa && (
                <span className="text-xs font-normal text-muted-foreground">· Mesa {orden.comanda.mesa}</span>
              )}
            </span>
          )}
          <span className={cn("text-xs rounded-full px-2 py-0.5 border", estadoCfg[dominante].bg)}>
            {estadoCfg[dominante].label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {tiempoTranscurrido(orden.createdAt)}
          </span>
          {dominante !== "LISTO" && (
            <button
              onClick={marcarTodosListos}
              className="text-xs rounded-lg px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 font-medium"
            >
              Todo listo
            </button>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="divide-y">
        {orden.items.map((item) => {
          const cfg = estadoCfg[item.estado]
          const puedeAvanzar = !!cfg.next
          return (
            <div
              key={item.id}
              className={cn(
                "flex items-center gap-3 px-4 py-3 transition-colors",
                puedeAvanzar && "hover:bg-muted/40 cursor-pointer",
                loading === item.id && "opacity-50"
              )}
              onClick={() => puedeAvanzar && avanzarEstado(item.id, item.estado)}
            >
              <span className="text-lg font-bold text-muted-foreground w-7 text-center">
                {item.cantidad}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{item.producto.nombre}</p>
                {item.nota && (
                  <p className="text-xs text-muted-foreground mt-0.5">📝 {item.nota}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className={cn("text-xs rounded-full px-2 py-0.5 border", cfg.bg)}>
                  {cfg.label}
                </span>
                {puedeAvanzar && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
