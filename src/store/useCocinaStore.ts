import { create } from "zustand"

export type EstadoItem = "PENDIENTE" | "EN_PREPARACION" | "LISTO" | "ENTREGADO"

export type CocinaItem = {
  id: string
  cantidad: number
  nota?: string | null
  estado: EstadoItem
  producto: { nombre: string }
}

export type CocinaOrden = {
  id: string
  createdAt: string
  /** presente en órdenes de mesa */
  mesa?: { numero: number } | null
  /** presente en comandas del menú público */
  comanda?: { nombre: string; tipo: string; mesa: string | null } | null
  items: CocinaItem[]
}

type CocinaStore = {
  ordenes: CocinaOrden[]
  filtro: "TODOS" | "PENDIENTE" | "EN_PREPARACION"
  setOrdenes: (ordenes: CocinaOrden[]) => void
  setFiltro: (filtro: CocinaStore["filtro"]) => void
  updateItemEstado: (itemId: string, estado: EstadoItem) => void
}

export const useCocinaStore = create<CocinaStore>((set) => ({
  ordenes: [],
  filtro: "TODOS",
  setOrdenes: (ordenes) => set({ ordenes }),
  setFiltro: (filtro) => set({ filtro }),
  updateItemEstado: (itemId, estado) =>
    set((s) => ({
      ordenes: s.ordenes
        .map((o) => ({
          ...o,
          items: o.items.map((i) => (i.id === itemId ? { ...i, estado } : i)),
        }))
        .filter((o) => o.items.some((i) => ["PENDIENTE", "EN_PREPARACION", "LISTO"].includes(i.estado))),
    })),
}))
