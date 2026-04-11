"use client"

import { useEffect, useCallback, useRef, useState } from "react"
import { toast } from "sonner"
import { RefreshCw, UtensilsCrossed, ShoppingBag, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

type ComandaItem = { id: string; cantidad: number; nota: string | null; producto: { nombre: string; imagen: string | null } }
type Mesero = { id: string; nombre: string }
type Comanda = {
  id: string
  nombre: string
  tipo: string
  mesa: string | null
  nota: string | null
  estado: string
  total: string
  mesero: Mesero | null
  items: ComandaItem[]
  createdAt: string
}

const ESTADOS = ["PENDIENTE", "ASIGNADA", "EN_PROCESO", "LISTA"] as const

const estadoConfig: Record<string, { label: string; color: string }> = {
  PENDIENTE:  { label: "Pendiente",  color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  ASIGNADA:   { label: "Asignada",   color: "bg-blue-100 text-blue-800 border-blue-200" },
  EN_PROCESO: { label: "En proceso", color: "bg-orange-100 text-orange-800 border-orange-200" },
  LISTA:      { label: "Lista",      color: "bg-green-100 text-green-800 border-green-200" },
}

const siguienteEstado: Record<string, string> = {
  ASIGNADA: "EN_PROCESO",
  EN_PROCESO: "LISTA",
  LISTA: "ENTREGADA",
}

function formatTiempo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return `${diff}s`
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  return `${Math.floor(diff / 3600)}h`
}

const POLL_INTERVAL = 15_000

export function ComandasView({
  initialData,
  meseros,
  isAdmin,
}: {
  initialData: Comanda[]
  meseros: Mesero[]
  isAdmin: boolean
}) {
  const [comandas, setComandas] = useState(initialData)
  const [filtro, setFiltro] = useState<string>("TODOS")
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const refreshingRef = useRef(false)

  const refresh = useCallback(async () => {
    if (refreshingRef.current) return
    refreshingRef.current = true
    setRefreshing(true)
    try {
      const res = await fetch("/api/comandas")
      if (res.ok) setComandas(await res.json())
    } finally {
      refreshingRef.current = false
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const id = setInterval(refresh, POLL_INTERVAL)
    return () => clearInterval(id)
  }, [refresh])

  const patch = async (id: string, data: Record<string, unknown>) => {
    setUpdatingId(id)
    const res = await fetch(`/api/comandas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    setUpdatingId(null)
    if (!res.ok) { toast.error("Error al actualizar"); return }
    const updated = await res.json()
    setComandas((prev) => prev.map((c) => c.id === id ? updated : c)
      .filter((c) => !["ENTREGADA", "CANCELADA"].includes(c.estado)))
  }

  const filtradas = filtro === "TODOS" ? comandas : comandas.filter((c) => c.estado === filtro)

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setFiltro("TODOS")}
          className={cn("rounded-full px-3 h-7 text-sm font-medium border transition-colors",
            filtro === "TODOS" ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted")}
        >
          Todas ({comandas.length})
        </button>
        {ESTADOS.map((e) => {
          const count = comandas.filter((c) => c.estado === e).length
          const cfg = estadoConfig[e]
          return (
            <button
              key={e}
              onClick={() => setFiltro(e)}
              className={cn("rounded-full px-3 h-7 text-sm font-medium border transition-colors",
                filtro === e ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted")}
            >
              {cfg.label} ({count})
            </button>
          )
        })}
        <button
          onClick={refresh}
          className="ml-auto rounded-full p-1.5 hover:bg-muted transition-colors"
          title="Actualizar"
        >
          <RefreshCw className={cn("h-4 w-4 text-muted-foreground", refreshing && "animate-spin")} />
        </button>
      </div>

      {/* Cards */}
      {filtradas.length === 0 ? (
        <div className="border rounded-xl p-16 text-center text-muted-foreground">
          No hay comandas activas
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtradas.map((c) => {
            const cfg = estadoConfig[c.estado] ?? { label: c.estado, color: "" }
            const siguiente = siguienteEstado[c.estado]
            const isUpdating = updatingId === c.id

            return (
              <div key={c.id} className="border rounded-xl p-4 space-y-3 bg-card">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {c.tipo === "EN_SITIO"
                        ? <UtensilsCrossed className="h-4 w-4 text-muted-foreground" />
                        : <ShoppingBag className="h-4 w-4 text-muted-foreground" />}
                      <span className="font-bold">{c.nombre}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.tipo === "EN_SITIO" ? `Mesa ${c.mesa}` : "Para llevar"}
                      {" · "}
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />{formatTiempo(c.createdAt)}
                      </span>
                    </p>
                  </div>
                  <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full border", cfg.color)}>
                    {cfg.label}
                  </span>
                </div>

                {/* Items */}
                <ul className="text-sm space-y-0.5 border-t pt-2">
                  {c.items.map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span className="text-muted-foreground">{item.cantidad}×</span>
                      <span className="flex-1 ml-2">{item.producto.nombre}</span>
                      {item.nota && <span className="text-xs text-muted-foreground italic ml-1">({item.nota})</span>}
                    </li>
                  ))}
                </ul>

                {c.nota && (
                  <p className="text-xs text-muted-foreground border-t pt-2 italic">📝 {c.nota}</p>
                )}

                <div className="flex justify-between items-center border-t pt-2">
                  <span className="font-bold text-sm">${Number(c.total).toFixed(2)}</span>
                  <span className="text-xs font-mono text-muted-foreground">{c.id.slice(-6).toUpperCase()}</span>
                </div>

                {/* Acciones admin */}
                {isAdmin && (
                  <div className="space-y-2 border-t pt-2">
                    {/* Asignar mesero */}
                    <Select
                      value={c.mesero?.id ?? "sin-asignar"}
                      onValueChange={(v) => patch(c.id, { meseroId: v === "sin-asignar" ? null : v })}
                      disabled={isUpdating}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Asignar mesero" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sin-asignar">Sin asignar</SelectItem>
                        {meseros.map((m) => (
                          <SelectItem key={m.id} value={m.id}>{m.nombre}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Avanzar estado */}
                    <div className="flex gap-2">
                      {siguiente && (
                        <button
                          onClick={() => patch(c.id, { estado: siguiente })}
                          disabled={isUpdating}
                          className="flex-1 h-8 text-xs rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                        >
                          {siguiente === "EN_PROCESO" ? "Iniciar" : siguiente === "LISTA" ? "Marcar lista" : "Entregar"}
                        </button>
                      )}
                      {c.estado === "PENDIENTE" && (
                        <button
                          onClick={() => patch(c.id, { estado: "CANCELADA" })}
                          disabled={isUpdating}
                          className="h-8 px-3 text-xs rounded-lg border text-destructive hover:bg-destructive/10 disabled:opacity-50 transition-colors"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Acciones mesero */}
                {!isAdmin && siguiente && (
                  <div className="border-t pt-2">
                    <button
                      onClick={() => patch(c.id, { estado: siguiente })}
                      disabled={isUpdating}
                      className="w-full h-8 text-xs rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
                    >
                      {siguiente === "LISTA" ? "Marcar lista" : "Entregar"}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
