import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CocinaView } from "./cocina-view"
import type { Destino } from "@prisma/client"

function getDestinos(rol: string): Destino[] {
  if (rol === "COCINERO") return ["COCINA"]
  if (rol === "BARTENDER") return ["BARTENDER"]
  if (rol === "COCTEL") return ["COCTEL"]
  return ["COCINA", "BARTENDER", "COCTEL"]
}

export default async function CocinaPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const destinos = getDestinos(session.user.rol)

  const [ordenes, comandas] = await Promise.all([
    prisma.orden.findMany({
      where: {
        estado: { in: ["EN_PROCESO", "LISTA"] },
        items: {
          some: {
            estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] },
            producto: { destino: { in: destinos } },
          },
        },
      },
      include: {
        mesa: { select: { numero: true } },
        items: {
          where: {
            estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] },
            producto: { destino: { in: destinos } },
          },
          include: { producto: { select: { nombre: true } } },
          orderBy: { id: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.comanda.findMany({
      where: {
        estado: { in: ["PENDIENTE", "ASIGNADA", "EN_PROCESO"] },
        items: {
          some: {
            estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] },
            producto: { destino: { in: destinos } },
          },
        },
      },
      include: {
        items: {
          where: {
            estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] },
            producto: { destino: { in: destinos } },
          },
          include: { producto: { select: { nombre: true } } },
          orderBy: { id: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ])

  const data = [
    ...ordenes.map((o) => ({
      id: o.id,
      createdAt: o.createdAt.toISOString(),
      mesa: o.mesa,
      comanda: null,
      items: o.items.map((i) => ({ ...i, precio: i.precio.toString() })),
    })),
    ...comandas.map((c) => ({
      id: c.id,
      createdAt: c.createdAt.toISOString(),
      mesa: null,
      comanda: { nombre: c.nombre, tipo: c.tipo, mesa: c.mesa ?? null },
      items: c.items.map((i) => ({ ...i, precio: i.precio.toString() })),
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  return <CocinaView initialData={data} rol={session.user.rol} />
}
