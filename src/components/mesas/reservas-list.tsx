"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { CalendarClock, Users, StickyNote } from "lucide-react"

type Reserva = {
  id: string
  cliente: string
  fecha: string
  personas: number
  nota: string | null
  estado: string
  mesa: { numero: number }
}

const estadoCfg: Record<string, { label: string; class: string }> = {
  PENDIENTE:  { label: "Pendiente",  class: "bg-yellow-100 text-yellow-700" },
  CONFIRMADA: { label: "Confirmada", class: "bg-green-100 text-green-700" },
}

function formatFecha(iso: string) {
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "short", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso))
}

export function ReservasList({ reservas: initial }: { reservas: Reserva[] }) {
  const router = useRouter()
  const [reservas, setReservas] = useState(initial)
  const [loading, setLoading] = useState<string | null>(null)

  const actualizarEstado = async (id: string, estado: string) => {
    setLoading(id)
    const res = await fetch(`/api/reservas/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    })
    setLoading(null)
    if (!res.ok) { toast.error("Error al actualizar"); return }
    if (estado === "CANCELADA" || estado === "COMPLETADA") {
      setReservas((prev) => prev.filter((r) => r.id !== id))
      toast.success(estado === "CANCELADA" ? "Reserva cancelada" : "Reserva completada")
    } else {
      setReservas((prev) => prev.map((r) => r.id === id ? { ...r, estado } : r))
      toast.success("Reserva actualizada")
    }
    router.refresh()
  }

  return (
    <div className="space-y-3">
      {reservas.map((r) => {
        const cfg = estadoCfg[r.estado] ?? estadoCfg.PENDIENTE
        return (
          <div key={r.id} className="rounded-lg border bg-card p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{r.cliente}</span>
                  <span className={cn("text-xs rounded-full px-2 py-0.5", cfg.class)}>
                    {cfg.label}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
                  <span className="font-medium text-foreground">Mesa {r.mesa.numero}</span>
                  <span className="flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {formatFecha(r.fecha)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {r.personas} persona{r.personas !== 1 ? "s" : ""}
                  </span>
                </div>
                {r.nota && (
                  <p className="flex items-start gap-1 text-xs text-muted-foreground italic">
                    <StickyNote className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    {r.nota}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 shrink-0">
                {r.estado === "PENDIENTE" && (
                  <button
                    onClick={() => actualizarEstado(r.id, "CONFIRMADA")}
                    disabled={loading === r.id}
                    className="text-xs rounded-md bg-green-100 text-green-700 hover:bg-green-200 px-2.5 py-1.5 font-medium disabled:opacity-50"
                  >
                    Confirmar
                  </button>
                )}
                <button
                  onClick={() => { if (confirm(`¿Cancelar reserva de ${r.cliente}?`)) actualizarEstado(r.id, "CANCELADA") }}
                  disabled={loading === r.id}
                  className="text-xs rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 px-2.5 py-1.5 disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
