import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ComprobanteView } from "./comprobante-view"

export default async function ComprobantePage({ params }: { params: Promise<{ ordenId: string }> }) {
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

  if (!orden || !orden.pago) notFound()

  const data = {
    orden: {
      id: orden.id,
      mesa: orden.mesa,
      usuario: orden.usuario,
      createdAt: orden.createdAt.toISOString(),
      items: orden.items.map((i) => ({ ...i, precio: i.precio.toString() })),
    },
    pago: {
      ...orden.pago,
      subtotal: orden.pago.subtotal.toString(),
      descuento: orden.pago.descuento.toString(),
      propina: orden.pago.propina.toString(),
      total: orden.pago.total.toString(),
      cambio: orden.pago.cambio.toString(),
      fecha: orden.pago.fecha.toISOString(),
    },
  }

  return <ComprobanteView data={data} />
}
