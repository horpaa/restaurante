"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useOrdenStore, type Orden, type OrdenItem } from "@/store/useOrdenStore"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Minus, Plus, Trash2, ShoppingCart, UtensilsCrossed } from "lucide-react"
import { cn } from "@/lib/utils"

type Producto = { id: string; nombre: string; precio: number }
type Categoria = { id: string; nombre: string; productos: Producto[] }
type Mesa = { id: string; numero: number; capacidad: number; estado: string }

const estadoItemLabel: Record<string, { label: string; class: string }> = {
  PENDIENTE: { label: "Pendiente", class: "bg-yellow-100 text-yellow-700" },
  EN_PREPARACION: { label: "Preparando", class: "bg-blue-100 text-blue-700" },
  LISTO: { label: "Listo", class: "bg-green-100 text-green-700" },
  ENTREGADO: { label: "Entregado", class: "bg-gray-100 text-gray-500" },
}

function calcTotal(items: OrdenItem[]) {
  return items.reduce((sum, i) => sum + Number(i.precio) * i.cantidad, 0)
}

export function MesaDetalle({
  mesa,
  ordenInicial,
  categorias,
}: {
  mesa: Mesa
  ordenInicial: Orden | null
  categorias: Categoria[]
}) {
  const router = useRouter()
  const { orden, setOrden, addOrUpdateItem, removeItem, updateItem, setEstado } = useOrdenStore()
  const [loadingItem, setLoadingItem] = useState<string | null>(null)
  const [abriendo, setAbriendo] = useState(false)
  const [catActiva, setCatActiva] = useState(categorias[0]?.id ?? "")

  useEffect(() => { setOrden(ordenInicial) }, [ordenInicial, setOrden])

  const abrirOrden = async () => {
    setAbriendo(true)
    const res = await fetch("/api/ordenes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mesaId: mesa.id }),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error al abrir orden"); setAbriendo(false); return }
    setOrden({ ...json, items: [] })
    setAbriendo(false)
    toast.success("Orden abierta")
  }

  const agregarProducto = async (producto: Producto) => {
    if (!orden) return
    setLoadingItem(producto.id)
    const res = await fetch(`/api/ordenes/${orden.id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productoId: producto.id, cantidad: 1 }),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error"); setLoadingItem(null); return }
    addOrUpdateItem(json)
    setLoadingItem(null)
  }

  const cambiarCantidad = async (item: OrdenItem, delta: number) => {
    if (!orden) return
    const nuevaCantidad = item.cantidad + delta
    setLoadingItem(item.id)

    if (nuevaCantidad <= 0) {
      const res = await fetch(`/api/ordenes/${orden.id}/items/${item.id}`, { method: "DELETE" })
      if (res.ok) { removeItem(item.id) } else { toast.error("Error al eliminar") }
    } else {
      const res = await fetch(`/api/ordenes/${orden.id}/items/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: nuevaCantidad }),
      })
      const json = await res.json()
      if (res.ok) { updateItem(json) } else { toast.error("Error al actualizar") }
    }
    setLoadingItem(null)
  }

  const cambiarEstadoOrden = async (nuevoEstado: string) => {
    if (!orden) return
    const res = await fetch(`/api/ordenes/${orden.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    })
    if (!res.ok) { toast.error("Error al actualizar orden"); return }

    if (nuevoEstado === "CANCELADA") {
      toast.success("Orden cancelada")
      setOrden(null)
      router.push("/mesas")
      router.refresh()
    } else if (nuevoEstado === "LISTA") {
      setEstado("LISTA")
      toast.success("Orden marcada como lista")
      router.push("/mesas")
      router.refresh()
    }
  }

  const irACaja = () => {
    if (!orden) return
    router.push(`/caja?ordenId=${orden.id}`)
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full">
      {/* Panel izquierdo: Orden */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold">Mesa {mesa.numero}</h1>
            <p className="text-sm text-muted-foreground">{mesa.capacidad} personas</p>
          </div>
          <button
            onClick={() => router.push("/mesas")}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Volver
          </button>
        </div>

        {!orden ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-12">
            <UtensilsCrossed className="h-12 w-12 text-muted-foreground/40" />
            <p className="text-muted-foreground text-center">No hay orden activa en esta mesa</p>
            <button
              onClick={abrirOrden}
              disabled={abriendo}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 h-9 text-sm font-medium text-primary-foreground hover:bg-primary/80 disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              {abriendo ? "Abriendo..." : "Abrir nueva orden"}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Header orden */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Orden activa</span>
                <Badge variant="secondary">{orden.estado.replace("_", " ")}</Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                Atendida por: {orden.usuario.nombre}
              </span>
            </div>

            {/* Items */}
            <div className="border rounded-lg overflow-hidden">
              {orden.items.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 text-sm">
                  Sin ítems aún — agrega productos desde el menú
                </p>
              ) : (
                <div className="divide-y">
                  {orden.items.map((item) => {
                    const cfg = estadoItemLabel[item.estado] ?? estadoItemLabel.PENDIENTE
                    return (
                      <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.producto.nombre}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={cn("text-xs rounded-full px-2 py-0.5", cfg.class)}>
                              {cfg.label}
                            </span>
                            {item.nota && (
                              <span className="text-xs text-muted-foreground truncate">
                                "{item.nota}"
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => cambiarCantidad(item, -1)}
                            disabled={loadingItem === item.id}
                            className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-sm font-medium">{item.cantidad}</span>
                          <button
                            onClick={() => cambiarCantidad(item, 1)}
                            disabled={loadingItem === item.id}
                            className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-medium w-20 text-right">
                          ${(Number(item.precio) * item.cantidad).toFixed(2)}
                        </span>
                        <button
                          onClick={() => cambiarCantidad(item, -item.cantidad)}
                          disabled={loadingItem === item.id}
                          className="text-destructive hover:text-destructive/70 disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Total */}
            {orden.items.length > 0 && (
              <>
                <Separator />
                <div className="flex justify-between text-base font-semibold px-1">
                  <span>Total</span>
                  <span>${calcTotal(orden.items).toFixed(2)}</span>
                </div>
              </>
            )}

            {/* Acciones */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={irACaja}
                disabled={orden.items.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 h-9 text-sm font-medium text-primary-foreground hover:bg-primary/80 disabled:opacity-40"
              >
                Cobrar cuenta
              </button>
              <button
                onClick={() => cambiarEstadoOrden("LISTA")}
                disabled={orden.estado === "LISTA" || orden.items.length === 0}
                className="inline-flex items-center rounded-lg border px-4 h-9 text-sm font-medium hover:bg-muted disabled:opacity-40"
              >
                Marcar lista
              </button>
              <button
                onClick={() => { if (confirm("¿Cancelar esta orden?")) cambiarEstadoOrden("CANCELADA") }}
                className="inline-flex items-center rounded-lg border border-destructive/30 text-destructive px-4 h-9 text-sm font-medium hover:bg-destructive/10"
              >
                Cancelar orden
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Panel derecho: Menú */}
      {orden && (
        <div className="lg:w-80 flex flex-col gap-3">
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Menú</h2>

          {/* Tabs de categoría */}
          <div className="flex flex-wrap gap-1.5">
            {categorias.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCatActiva(cat.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  catActiva === cat.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                {cat.nombre}
              </button>
            ))}
          </div>

          {/* Productos */}
          <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[60vh]">
            {categorias
              .find((c) => c.id === catActiva)
              ?.productos.map((p) => (
                <button
                  key={p.id}
                  onClick={() => agregarProducto(p)}
                  disabled={loadingItem === p.id}
                  className="flex items-center justify-between rounded-lg border px-3 py-2.5 text-left hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <span className="text-sm font-medium">{p.nombre}</span>
                  <span className="text-sm text-muted-foreground ml-2 shrink-0">
                    ${Number(p.precio).toFixed(2)}
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
