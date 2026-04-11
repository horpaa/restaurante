import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import type { Destino } from "@prisma/client"

function getDestinos(rol: string): Destino[] {
  if (rol === "COCINERO") return ["COCINA"]
  if (rol === "BARTENDER") return ["BARTENDER"]
  if (rol === "COCTEL") return ["COCTEL"]
  // ADMIN ve todo
  return ["COCINA", "BARTENDER", "COCTEL"]
}

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const destinos = getDestinos(session.user.rol)

  // Órdenes de mesa — filtradas por destino según rol
  const ordenes = await prisma.orden.findMany({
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
  })

  // Comandas del menú público — filtradas por destino según rol
  const comandas = await prisma.comanda.findMany({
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
  })

  const result = [
    ...ordenes.map((o) => ({
      id: o.id,
      createdAt: o.createdAt.toISOString(),
      mesa: o.mesa,
      comanda: null,
      items: o.items.map((i) => ({
        id: i.id,
        cantidad: i.cantidad,
        nota: i.nota,
        estado: i.estado,
        producto: i.producto,
      })),
    })),
    ...comandas.map((c) => ({
      id: c.id,
      createdAt: c.createdAt.toISOString(),
      mesa: null,
      comanda: { nombre: c.nombre, tipo: c.tipo, mesa: c.mesa ?? null },
      items: c.items.map((i) => ({
        id: i.id,
        cantidad: i.cantidad,
        nota: i.nota,
        estado: i.estado,
        producto: i.producto,
      })),
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  return NextResponse.json(result)
}
