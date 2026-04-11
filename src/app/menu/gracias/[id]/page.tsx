import Link from "next/link"
import { CheckCircle } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"

export default async function GraciasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const comanda = await prisma.comanda.findUnique({
    where: { id },
    select: { id: true, nombre: true, tipo: true, mesa: true, total: true },
  })

  if (!comanda) notFound()

  const codigo = comanda.id.slice(-6).toUpperCase()

  return (
    <div className="py-16 flex flex-col items-center text-center space-y-6 max-w-sm mx-auto">
      <CheckCircle className="h-20 w-20 text-green-500" />

      <div>
        <h1 className="text-2xl font-bold">¡Pedido recibido!</h1>
        <p className="text-muted-foreground mt-1">Tu orden está siendo procesada</p>
      </div>

      <div className="w-full border rounded-xl p-4 space-y-3 text-left">
        <div className="flex justify-between">
          <span className="text-muted-foreground text-sm">Código</span>
          <span className="font-mono font-bold text-lg tracking-widest">{codigo}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground text-sm">Nombre</span>
          <span className="font-medium">{comanda.nombre}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground text-sm">Tipo</span>
          <span className="font-medium">
            {comanda.tipo === "EN_SITIO" ? `🍽️ Mesa ${comanda.mesa}` : "🥡 Para llevar"}
          </span>
        </div>
        <div className="flex justify-between border-t pt-3">
          <span className="font-bold">Total</span>
          <span className="font-bold text-primary">${Number(comanda.total).toFixed(2)}</span>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Muestra el código <strong>{codigo}</strong> a tu mesero si lo necesitas
      </p>

      <Link
        href="/menu"
        className="inline-flex items-center justify-center rounded-lg border px-6 h-10 text-sm font-medium hover:bg-muted transition-colors"
      >
        Hacer otro pedido
      </Link>
    </div>
  )
}
