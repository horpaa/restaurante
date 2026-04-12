import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET() {
  const productos = await prisma.producto.findMany({
    where: { activo: true, enMenu: true },
    include: { categoria: { select: { id: true, nombre: true } } },
    orderBy: [{ categoria: { nombre: "asc" } }, { nombre: "asc" }],
  })

  return NextResponse.json(
    productos.map((p) => ({ ...p, precio: p.precio.toString() }))
  )
}
