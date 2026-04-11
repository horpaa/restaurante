"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Minus, ShoppingBag, ImageOff } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { cn } from "@/lib/utils"

type Producto = {
  id: string
  nombre: string
  descripcion: string | null
  precio: string
  imagen: string | null
  categoria: { id: string; nombre: string }
}

export function MenuClient({ productos }: { productos: Producto[] }) {
  const router = useRouter()
  const { items, add, increment, decrement } = useCartStore()
  const [categoriaActiva, setCategoriaActiva] = useState<string>("TODOS")

  const categorias = [
    { id: "TODOS", nombre: "Todos" },
    ...Array.from(new Map(productos.map((p) => [p.categoria.id, p.categoria])).values()),
  ]

  const filtrados = categoriaActiva === "TODOS"
    ? productos
    : productos.filter((p) => p.categoria.id === categoriaActiva)

  const totalItems = items.reduce((s, i) => s + i.cantidad, 0)
  const totalPrecio = items.reduce((s, i) => s + i.cantidad * i.precio, 0)
  const getQty = (id: string) => items.find((i) => i.id === id)?.cantidad ?? 0

  return (
    <>
      {/* Filtros */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-8 scrollbar-none">
        {categorias.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategoriaActiva(c.id)}
            className={cn(
              "rounded-none px-5 py-2 text-xs font-bold uppercase tracking-widest whitespace-nowrap border transition-colors",
              categoriaActiva === c.id
                ? "bg-[#c8860a] text-black border-[#c8860a]"
                : "border-white/20 text-white/50 hover:border-white/50 hover:text-white"
            )}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtrados.map((p) => {
          const qty = getQty(p.id)
          return (
            <div key={p.id} className="group flex flex-col bg-white/5 border border-white/10 hover:border-white/20 transition-colors">
              {/* Imagen */}
              <div className="relative aspect-square overflow-hidden bg-white/5">
                {p.imagen ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imagen}
                    alt={p.nombre}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageOff className="h-8 w-8 text-white/20" />
                  </div>
                )}
                {p.descripcion && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent px-3 pt-8 pb-3">
                    <p className="text-white/90 text-[11px] font-medium leading-snug line-clamp-2 text-center">{p.descripcion}</p>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-3 flex flex-col flex-1 gap-3">
                <div>
                  <p className="text-[#c8860a] text-[10px] uppercase tracking-widest">{p.categoria.nombre}</p>
                  <p className="text-white font-semibold text-sm leading-tight mt-0.5">{p.nombre}</p>
                  <p className="text-white/80 font-bold mt-1">${Number(p.precio).toFixed(2)}</p>
                </div>

                {qty === 0 ? (
                  <button
                    onClick={() => add({ id: p.id, nombre: p.nombre, precio: Number(p.precio), imagen: p.imagen })}
                    className="mt-auto flex items-center justify-center gap-1.5 bg-[#c8860a] hover:bg-[#d4920f] text-black text-xs font-bold uppercase tracking-wider h-8 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                ) : (
                  <div className="mt-auto flex items-center justify-between border border-white/20 h-8 px-1">
                    <button onClick={() => decrement(p.id)} className="h-6 w-6 flex items-center justify-center text-white/60 hover:text-white">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-bold text-sm text-[#c8860a]">{qty}</span>
                    <button onClick={() => increment(p.id)} className="h-6 w-6 flex items-center justify-center text-white/60 hover:text-white">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Cart bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
          <div className="max-w-4xl mx-auto">
            <button
              onClick={() => router.push("/menu/confirmar")}
              className="w-full flex items-center justify-between bg-[#c8860a] hover:bg-[#d4920f] text-black px-5 h-14 font-bold uppercase tracking-wider text-sm transition-colors"
            >
              <span className="flex items-center gap-3">
                <ShoppingBag className="h-5 w-5" />
                <span className="bg-black/20 text-black text-xs font-black rounded-full w-5 h-5 flex items-center justify-center">
                  {totalItems}
                </span>
              </span>
              <span>Ver pedido</span>
              <span>${totalPrecio.toFixed(2)}</span>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
