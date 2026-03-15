"use client"

import { useRouter } from "next/navigation"
import { Clock, CreditCard } from "lucide-react"
import { cn } from "@/lib/utils"

type OrdenResumen = {
  id: string
  estado: string
  createdAt: string
  mesa: { numero: number }
  usuario: { nombre: string }
  _count: { items: number }
}

const estadoCfg: Record<string, { label: string; class: string }> = {
  ABIERTA:      { label: "Abierta",    class: "bg-gray-100 text-gray-600" },
  EN_PROCESO:   { label: "En proceso", class: "bg-blue-100 text-blue-700" },
  LISTA:        { label: "Lista",      class: "bg-green-100 text-green-700" },
}

function tiempoTranscurrido(fecha: string) {
  const mins = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000)
  if (mins < 60) return `${mins} min`
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

export function CajaOrdenesView({ initialData }: { initialData: OrdenResumen[] }) {
  const router = useRouter()

  if (initialData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-16 text-muted-foreground">
        <CreditCard className="h-10 w-10 opacity-30" />
        <p className="text-sm">No hay órdenes pendientes de cobro</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {initialData.map((o) => {
        const cfg = estadoCfg[o.estado] ?? estadoCfg.ABIERTA
        return (
          <button
            key={o.id}
            onClick={() => router.push(`/caja/${o.id}`)}
            className="flex flex-col gap-3 rounded-xl border-2 p-4 text-left hover:border-primary transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">Mesa {o.mesa.numero}</span>
              <span className={cn("text-xs rounded-full px-2.5 py-0.5 font-medium", cfg.class)}>
                {cfg.label}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{o._count.items} ítem{o._count.items !== 1 ? "s" : ""}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {tiempoTranscurrido(o.createdAt)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Mesero: {o.usuario.nombre}</p>
          </button>
        )
      })}
    </div>
  )
}
