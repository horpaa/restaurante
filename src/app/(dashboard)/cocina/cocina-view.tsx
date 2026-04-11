"use client"

import { useEffect, useCallback, useRef } from "react"
import { useCocinaStore, type CocinaOrden } from "@/store/useCocinaStore"
import { ComandaCard } from "@/components/cocina/comanda-card"
import { cn } from "@/lib/utils"
import { RefreshCw, UtensilsCrossed } from "lucide-react"

const POLL_INTERVAL = 15_000

const filtros = [
  { key: "TODOS", label: "Todas" },
  { key: "PENDIENTE", label: "Pendientes" },
  { key: "EN_PREPARACION", label: "Preparando" },
] as const

const rolTitulos: Record<string, string> = {
  COCINERO: "Cocina",
  BARTENDER: "Bartender",
  COCTEL: "Cócteles",
}

export function CocinaView({ initialData, rol }: { initialData: CocinaOrden[]; rol: string }) {
  const { ordenes, filtro, setOrdenes, setFiltro } = useCocinaStore()
  const refreshingRef = useRef(false)
  const titulo = rolTitulos[rol] ?? "Preparación"

  useEffect(() => {
    setOrdenes(initialData)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = useCallback(async () => {
    if (refreshingRef.current) return
    refreshingRef.current = true
    try {
      const res = await fetch("/api/cocina")
      if (res.ok) {
        const data = await res.json()
        setOrdenes(data)
      }
    } finally {
      refreshingRef.current = false
    }
  }, [setOrdenes])

  // Polling cada 15 segundos
  useEffect(() => {
    const id = setInterval(refresh, POLL_INTERVAL)
    return () => clearInterval(id)
  }, [refresh])

  const ordenesFiltradas = ordenes.filter((o) => {
    if (filtro === "TODOS") return true
    return o.items.some((i) => i.estado === filtro)
  })

  const countPendiente = ordenes.filter((o) => o.items.some((i) => i.estado === "PENDIENTE")).length
  const countPreparando = ordenes.filter((o) => o.items.some((i) => i.estado === "EN_PREPARACION")).length

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Preparación — {titulo}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {ordenes.length} comanda{ordenes.length !== 1 ? "s" : ""} activa
            {ordenes.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={refresh}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Actualizar
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        {filtros.map((f) => {
          const count = f.key === "PENDIENTE" ? countPendiente : f.key === "EN_PREPARACION" ? countPreparando : ordenes.length
          return (
            <button
              key={f.key}
              onClick={() => setFiltro(f.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-sm font-medium transition-colors",
                filtro === f.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
              {count > 0 && (
                <span className={cn(
                  "rounded-full px-1.5 text-xs font-bold",
                  filtro === f.key ? "bg-white/20" : "bg-foreground/10"
                )}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Comandas */}
      {ordenesFiltradas.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
          <UtensilsCrossed className="h-12 w-12 opacity-30" />
          <p className="text-sm">No hay comandas pendientes</p>
          <p className="text-xs opacity-60">Se actualizará automáticamente cada 15 segundos</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 overflow-y-auto pb-4">
          {ordenesFiltradas.map((orden) => (
            <ComandaCard key={orden.id} orden={orden} />
          ))}
        </div>
      )}
    </div>
  )
}
