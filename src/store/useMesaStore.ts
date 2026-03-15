import { create } from "zustand"

export type OrdenResumen = {
  id: string
  estado: string
  createdAt: string
  _count: { items: number }
}

export type Mesa = {
  id: string
  numero: number
  capacidad: number
  estado: "LIBRE" | "OCUPADA" | "RESERVADA"
  ordenes: OrdenResumen[]
}

type MesaStore = {
  mesas: Mesa[]
  setMesas: (mesas: Mesa[]) => void
  updateMesa: (mesa: Partial<Mesa> & { id: string }) => void
}

export const useMesaStore = create<MesaStore>((set) => ({
  mesas: [],
  setMesas: (mesas) => set({ mesas }),
  updateMesa: (updated) =>
    set((s) => ({
      mesas: s.mesas.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)),
    })),
}))
