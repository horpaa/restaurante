import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CocinaView } from "./cocina-view"

export default async function CocinaPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const ordenes = await prisma.orden.findMany({
    where: {
      estado: { in: ["EN_PROCESO", "LISTA"] },
      items: { some: { estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] } } },
    },
    include: {
      mesa: { select: { numero: true } },
      items: {
        where: { estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] } },
        include: { producto: { select: { nombre: true } } },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  })

  const data = ordenes.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: o.items.map((item) => ({
      ...item,
      precio: item.precio.toString(),
    })),
  }))

  return <CocinaView initialData={data} />
}
