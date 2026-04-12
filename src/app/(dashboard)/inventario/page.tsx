import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Plus, AlertTriangle, Upload } from "lucide-react"
import { InventarioTable } from "./inventario-table"

export default async function InventarioPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const productos = await prisma.producto.findMany({
    include: { categoria: { select: { id: true, nombre: true } } },
    orderBy: [{ categoria: { nombre: "asc" } }, { nombre: "asc" }],
  })

  const data = productos.map((p) => ({ ...p, precio: p.precio.toString(), imagen: p.imagen ?? null }))

  const bajoStock = data.filter((p) => p.stock <= p.stockMinimo).length

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Inventario</h1>
          {bajoStock > 0 && (
            <p className="flex items-center gap-1.5 text-sm text-yellow-600 mt-0.5">
              <AlertTriangle className="h-4 w-4" />
              {bajoStock} producto{bajoStock > 1 ? "s" : ""} con stock bajo o agotado
            </p>
          )}
        </div>
        {session.user.rol === "ADMIN" && (
          <div className="flex gap-2">
            <Link
              href="/inventario/importar"
              className="inline-flex items-center gap-2 rounded-lg border px-3 h-8 text-sm font-medium transition-colors hover:bg-muted"
            >
              <Upload className="h-4 w-4" />
              Importar CSV
            </Link>
            <Link
              href="/inventario/nuevo"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 h-8 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
            >
              <Plus className="h-4 w-4" />
              Nuevo producto
            </Link>
          </div>
        )}
      </div>
      <InventarioTable initialData={data} isAdmin={session.user.rol === "ADMIN"} />
    </div>
  )
}
