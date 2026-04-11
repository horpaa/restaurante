import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ProductoForm } from "@/components/inventario/producto-form"

export default async function EditarProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/inventario")

  const { id } = await params
  const [raw, categorias] = await Promise.all([
    prisma.producto.findUnique({
      where: { id },
      include: { categoria: { select: { id: true, nombre: true } } },
    }),
    prisma.categoria.findMany({ orderBy: { nombre: "asc" } }),
  ])

  if (!raw) notFound()

  const producto = { ...raw, precio: raw.precio.toString(), destino: raw.destino as "COCINA" | "BARRA", enMenu: raw.enMenu }

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Editar: {producto.nombre}</h1>
      <ProductoForm producto={producto} categorias={categorias} />
    </div>
  )
}
