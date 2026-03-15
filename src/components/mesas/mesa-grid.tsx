"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useMesaStore, type Mesa } from "@/store/useMesaStore"
import { cn } from "@/lib/utils"

const estadoConfig = {
  LIBRE: { label: "Libre", bg: "bg-green-50 border-green-200 hover:border-green-400", dot: "bg-green-500" },
  OCUPADA: { label: "Ocupada", bg: "bg-amber-50 border-amber-200 hover:border-amber-400", dot: "bg-amber-500" },
  RESERVADA: { label: "Reservada", bg: "bg-blue-50 border-blue-200 hover:border-blue-400", dot: "bg-blue-500" },
}

export function MesaGrid({ initialData }: { initialData: Mesa[] }) {
  const router = useRouter()
  const { mesas, setMesas } = useMesaStore()

  useEffect(() => { setMesas(initialData) }, [initialData, setMesas])

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {mesas.map((mesa) => {
        const cfg = estadoConfig[mesa.estado]
        const orden = mesa.ordenes[0]
        return (
          <button
            key={mesa.id}
            onClick={() => router.push(`/mesas/${mesa.id}`)}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-xl border-2 p-4 h-36 transition-all cursor-pointer text-left",
              cfg.bg
            )}
          >
            <span className="text-3xl font-bold text-foreground">{mesa.numero}</span>
            <span className="text-xs text-muted-foreground mt-1">{mesa.capacidad} pers.</span>
            <div className="flex items-center gap-1.5 mt-2">
              <span className={cn("h-2 w-2 rounded-full", cfg.dot)} />
              <span className="text-xs font-medium">{cfg.label}</span>
            </div>
            {orden && (
              <span className="absolute top-2 right-2 text-xs bg-amber-100 text-amber-700 rounded-full px-2 py-0.5">
                {orden._count.items} ítem{orden._count.items !== 1 ? "s" : ""}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
