"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useCartStore } from "@/store/useCartStore"
import { Minus, Plus, Trash2, ArrowLeft } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MessageSquare } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export default function ConfirmarPage() {
  const router = useRouter()
  const { items, increment, decrement, remove, setNota, clear } = useCartStore()

  const [nombre, setNombre] = useState("")
  const [tipo, setTipo] = useState<"EN_SITIO" | "PARA_LLEVAR">("EN_SITIO")
  const [mesa, setMesa] = useState("")
  const [nota, setNotaGeneral] = useState("")
  const [loading, setLoading] = useState(false)

  const total = items.reduce((s, i) => s + i.cantidad * i.precio, 0)

  if (items.length === 0) {
    return (
      <div className="pt-32 py-16 text-center space-y-4">
        <p className="text-white/50">Tu carrito está vacío</p>
        <Button onClick={() => router.push("/menu")}>Ver menú</Button>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nombre.trim()) { toast.error("Ingresa tu nombre"); return }
    if (tipo === "EN_SITIO" && !mesa.trim()) { toast.error("Ingresa el número de mesa"); return }

    setLoading(true)
    const res = await fetch("/api/comandas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: nombre.trim(),
        tipo,
        mesa: tipo === "EN_SITIO" ? mesa.trim() : undefined,
        nota: nota.trim() || undefined,
        items: items.map((i) => ({
          productoId: i.id,
          cantidad: i.cantidad,
          precio: i.precio,
          nota: i.nota?.trim() || undefined,
        })),
      }),
    })

    setLoading(false)

    if (!res.ok) { toast.error("Error al enviar el pedido"); return }

    const json = await res.json()
    clear()
    router.push(`/menu/gracias/${json.id}`)
  }

  return (
    <div className="pt-24 pb-16 px-6 max-w-lg mx-auto space-y-6">
      <button onClick={() => router.push("/menu")} className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors">
        <ArrowLeft className="h-4 w-4" /> Volver al menú
      </button>

      <h1 className="text-3xl font-black uppercase">Tu pedido</h1>

      {/* Items del carrito */}
      <div className="border border-white/10 divide-y divide-white/10">
        {items.map((item) => (
          <div key={item.id} className="p-3 space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{item.nombre}</p>
                <p className="text-sm text-muted-foreground">${(item.precio * item.cantidad).toFixed(2)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => decrement(item.id)} className="h-7 w-7 flex items-center justify-center rounded-md border hover:bg-muted">
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-bold">{item.cantidad}</span>
                <button onClick={() => increment(item.id)} className="h-7 w-7 flex items-center justify-center rounded-md border hover:bg-muted">
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => remove(item.id)} className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive ml-1">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="relative">
              <MessageSquare className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/30 pointer-events-none" />
              <input
                type="text"
                placeholder="Comentario (sin cebolla, término, alergias…)"
                value={item.nota ?? ""}
                onChange={(e) => setNota(item.id, e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-md pl-8 pr-3 py-1.5 text-xs text-white/80 placeholder:text-white/25 focus:outline-none focus:border-white/30"
              />
            </div>
          </div>
        ))}
        <div className="flex justify-between items-center p-3 font-bold">
          <span>Total</span>
          <span className="text-primary text-lg">${total.toFixed(2)}</span>
        </div>
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="nombre">Tu nombre *</Label>
          <Input
            id="nombre"
            placeholder="Ej: Carlos García"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>

        {/* Tipo de pedido */}
        <div className="space-y-2">
          <Label>Tipo de pedido *</Label>
          <div className="grid grid-cols-2 gap-2">
            {(["EN_SITIO", "PARA_LLEVAR"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipo(t)}
                className={cn(
                  "rounded-xl border-2 p-4 text-center transition-colors",
                  tipo === t ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/40"
                )}
              >
                <div className="text-2xl mb-1">{t === "EN_SITIO" ? "🍽️" : "🥡"}</div>
                <div className="font-medium text-sm">{t === "EN_SITIO" ? "Comer aquí" : "Para llevar"}</div>
              </button>
            ))}
          </div>
        </div>

        {tipo === "EN_SITIO" && (
          <div className="space-y-1">
            <Label htmlFor="mesa">Número de mesa *</Label>
            <Input
              id="mesa"
              placeholder="Ej: 5"
              value={mesa}
              onChange={(e) => setMesa(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-1">
          <Label htmlFor="nota">Notas (opcional)</Label>
          <Textarea
            id="nota"
            placeholder="Alergias, preferencias, instrucciones especiales..."
            value={nota}
            onChange={(e) => setNotaGeneral(e.target.value)}
            rows={2}
          />
        </div>

        <Button type="submit" className="w-full h-12 text-base" disabled={loading}>
          {loading ? "Enviando pedido..." : `Confirmar pedido · $${total.toFixed(2)}`}
        </Button>
      </form>
    </div>
  )
}
