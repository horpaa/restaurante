import { create } from "zustand"

export type OrdenItem = {
  id: string
  productoId: string
  producto: { id: string; nombre: string }
  cantidad: number
  precio: string
  nota?: string | null
  estado: string
  cuenta: number
}

export type Orden = {
  id: string
  mesaId: string
  estado: string
  createdAt: string
  updatedAt: string
  usuario: { nombre: string }
  items: OrdenItem[]
}

type OrdenStore = {
  orden: Orden | null
  setOrden: (orden: Orden | null) => void
  addOrUpdateItem: (item: OrdenItem) => void
  updateItem: (item: OrdenItem) => void
  removeItem: (id: string) => void
  setEstado: (estado: string) => void
}

export const useOrdenStore = create<OrdenStore>((set) => ({
  orden: null,
  setOrden: (orden) => set({ orden }),
  addOrUpdateItem: (item) =>
    set((s) => {
      if (!s.orden) return s
      const exists = s.orden.items.find((i) => i.id === item.id)
      const items = exists
        ? s.orden.items.map((i) => (i.id === item.id ? item : i))
        : [...s.orden.items, item]
      return { orden: { ...s.orden, items } }
    }),
  updateItem: (item) =>
    set((s) => {
      if (!s.orden) return s
      return { orden: { ...s.orden, items: s.orden.items.map((i) => (i.id === item.id ? item : i)) } }
    }),
  removeItem: (id) =>
    set((s) => {
      if (!s.orden) return s
      return { orden: { ...s.orden, items: s.orden.items.filter((i) => i.id !== id) } }
    }),
  setEstado: (estado) =>
    set((s) => (s.orden ? { orden: { ...s.orden, estado } } : s)),
}))
