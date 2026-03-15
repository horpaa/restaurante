import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const ordenes = await prisma.orden.findMany({
    where: {
      estado: { in: ["EN_PROCESO", "LISTA"] },
      items: {
        some: { estado: { in: ["PENDIENTE", "EN_PREPARACION", "LISTO"] } },
      },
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

  return NextResponse.json(ordenes)
}
