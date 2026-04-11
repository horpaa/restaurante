import { create } from "zustand"
import { persist } from "zustand/middleware"

export type CartItem = {
  id: string
  nombre: string
  precio: number
  imagen: string | null
  cantidad: number
  nota?: string
}

type CartStore = {
  items: CartItem[]
  add: (item: Omit<CartItem, "cantidad" | "nota">) => void
  remove: (id: string) => void
  increment: (id: string) => void
  decrement: (id: string) => void
  setNota: (id: string, nota: string) => void
  clear: () => void
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((s) => {
          const existing = s.items.find((i) => i.id === item.id)
          if (existing) {
            return { items: s.items.map((i) => i.id === item.id ? { ...i, cantidad: i.cantidad + 1 } : i) }
          }
          return { items: [...s.items, { ...item, cantidad: 1 }] }
        }),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      increment: (id) =>
        set((s) => ({ items: s.items.map((i) => i.id === id ? { ...i, cantidad: i.cantidad + 1 } : i) })),
      decrement: (id) =>
        set((s) => {
          const item = s.items.find((i) => i.id === id)
          if (!item) return s
          if (item.cantidad <= 1) return { items: s.items.filter((i) => i.id !== id) }
          return { items: s.items.map((i) => i.id === id ? { ...i, cantidad: i.cantidad - 1 } : i) }
        }),
      setNota: (id, nota) =>
        set((s) => ({ items: s.items.map((i) => i.id === id ? { ...i, nota } : i) })),
      clear: () => set({ items: [] }),
    }),
    { name: "cart" }
  )
)
