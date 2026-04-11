import { create } from "zustand"

export type Categoria = { id: string; nombre: string }

export type Producto = {
  id: string
  nombre: string
  precio: string
  descripcion: string | null
  imagen: string | null
  stock: number
  stockMinimo: number
  destino: "COCINA" | "BARRA" | "BARTENDER" | "COCTEL"
  enMenu: boolean
  activo: boolean
  categoria: Categoria
  categoriaId: string
}

type InventarioStore = {
  productos: Producto[]
  categorias: Categoria[]
  setProductos: (productos: Producto[]) => void
  setCategorias: (categorias: Categoria[]) => void
  addProducto: (p: Producto) => void
  updateProducto: (p: Producto) => void
  updateStock: (id: string, stock: number) => void
}

export const useInventarioStore = create<InventarioStore>((set) => ({
  productos: [],
  categorias: [],
  setProductos: (productos) => set({ productos }),
  setCategorias: (categorias) => set({ categorias }),
  addProducto: (p) => set((s) => ({ productos: [p, ...s.productos] })),
  updateProducto: (p) =>
    set((s) => ({ productos: s.productos.map((x) => (x.id === p.id ? p : x)) })),
  updateStock: (id, stock) =>
    set((s) => ({ productos: s.productos.map((x) => (x.id === id ? { ...x, stock } : x)) })),
}))
