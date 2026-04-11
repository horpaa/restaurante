import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { PagoForm } from "./pago-form"

export default async function PagoPage({ params }: { params: Promise<{ ordenId: string }> }) {
  const session = await auth()
  if (!session) redirect("/login")

  const { ordenId } = await params

  const orden = await prisma.orden.findUnique({
    where: { id: ordenId },
    include: {
      mesa: { select: { numero: true } },
      usuario: { select: { nombre: true } },
      items: {
        include: { producto: { select: { nombre: true } } },
        orderBy: { id: "asc" },
      },
      pago: true,
    },
  })

  if (!orden) notFound()
  if (orden.pago) redirect(`/caja/${ordenId}/comprobante`)

  const data = {
    ...orden,
    createdAt: orden.createdAt.toISOString(),
    updatedAt: orden.updatedAt.toISOString(),
    items: orden.items.map((i) => ({ ...i, precio: i.precio.toString(), cuenta: i.cuenta })),
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold mb-6">Cobrar — Mesa {orden.mesa.numero}</h1>
      <PagoForm orden={data} />
    </div>
  )
}
