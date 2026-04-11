import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CompraForm } from "./compra-form"

export default async function NuevaCompraPage() {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/compras")

  const productos = await prisma.producto.findMany({
    where: { activo: true },
    include: { categoria: { select: { nombre: true } } },
    orderBy: [{ categoria: { nombre: "asc" } }, { nombre: "asc" }],
  })

  const data = productos.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    categoria: p.categoria,
  }))

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Nueva compra</h1>
      <CompraForm productos={data} />
    </div>
  )
}
