import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const ordenes = await prisma.orden.findMany({
    where: {
      estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] },
      pago: null,
    },
    include: {
      mesa: { select: { numero: true } },
      usuario: { select: { nombre: true } },
      items: {
        include: { producto: { select: { nombre: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
  })

  return NextResponse.json(ordenes)
}
