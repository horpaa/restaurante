"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useMesaStore, type Mesa } from "@/store/useMesaStore"
import { cn } from "@/lib/utils"
import { CalendarClock, Link2 } from "lucide-react"

type ReservaResumen = { id: string; cliente: string; fecha: string; personas: number }
type MesaConReserva = Mesa & { reservas?: ReservaResumen[] }

const estadoConfig = {
  LIBRE:    { label: "Libre",    bg: "bg-green-50 border-green-200 hover:border-green-400",  dot: "bg-green-500" },
  OCUPADA:  { label: "Ocupada",  bg: "bg-amber-50 border-amber-200 hover:border-amber-400",  dot: "bg-amber-500" },
  RESERVADA:{ label: "Reservada",bg: "bg-blue-50 border-blue-200 hover:border-blue-400",     dot: "bg-blue-500"  },
}

function formatHora(iso: string) {
  return new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
}

export function MesaGrid({ initialData }: { initialData: MesaConReserva[] }) {
  const router = useRouter()
  const { mesas, setMesas } = useMesaStore()

  useEffect(() => { setMesas(initialData) }, [initialData, setMesas])

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {(mesas as MesaConReserva[]).map((mesa) => {
        const cfg = estadoConfig[mesa.estado]
        const orden = mesa.ordenes[0]
        const reserva = mesa.reservas?.[0]
        const capacidadTotal = mesa.capacidad + (mesa.mesasSecundarias?.reduce((s, m) => s + m.capacidad, 0) ?? 0)
        const esSecundaria = !!mesa.mesaPrincipalId
        const tieneSecundarias = (mesa.mesasSecundarias?.length ?? 0) > 0

        return (
          <button
            key={mesa.id}
            onClick={() => router.push(`/mesas/${mesa.id}`)}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-xl border-2 p-4 h-36 transition-all cursor-pointer text-left",
              cfg.bg,
              esSecundaria && "opacity-70"
            )}
          >
            <span className="text-3xl font-bold text-foreground">{mesa.numero}</span>
            <span className="text-xs text-muted-foreground mt-0.5">{capacidadTotal} pers.</span>

            <div className="flex items-center gap-1.5 mt-1.5">
              <span className={cn("h-2 w-2 rounded-full", cfg.dot)} />
              <span className="text-xs font-medium">{cfg.label}</span>
            </div>

            {/* Mesero asignado */}
            {mesa.mesero && (
              <span className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-full px-1">
                {mesa.mesero.nombre}
              </span>
            )}

            {/* Reserva próxima */}
            {reserva && mesa.estado === "RESERVADA" && (
              <div className="absolute top-1.5 left-2 flex items-center gap-0.5 text-[10px] text-blue-600">
                <CalendarClock className="h-3 w-3" />
                <span className="truncate max-w-[60px]">{reserva.cliente}</span>
              </div>
            )}

            {/* Hora de reserva */}
            {reserva && mesa.estado === "RESERVADA" && (
              <span className="text-[10px] text-blue-500">{formatHora(reserva.fecha)}</span>
            )}

            {/* Indicator de mesas unidas */}
            {tieneSecundarias && (
              <span className="absolute top-1.5 right-2 text-muted-foreground">
                <Link2 className="h-3 w-3" />
              </span>
            )}
            {esSecundaria && (
              <span className="absolute top-1.5 right-2 text-muted-foreground text-[10px]">
                +{mesa.mesaPrincipal?.numero}
              </span>
            )}

            {/* Contador de ítems */}
            {orden && (
              <span className="absolute bottom-2 right-2 text-xs bg-amber-100 text-amber-700 rounded-full px-1.5 py-0.5">
                {orden._count.items}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
