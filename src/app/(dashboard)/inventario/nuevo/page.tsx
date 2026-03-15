import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ProductoForm } from "@/components/inventario/producto-form"

export default async function NuevoProductoPage() {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/inventario")

  const categorias = await prisma.categoria.findMany({ orderBy: { nombre: "asc" } })

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Nuevo producto</h1>
      <ProductoForm categorias={categorias} />
    </div>
  )
}
