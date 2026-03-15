import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const usuarios = await prisma.usuario.findMany({
    where: { activo: true },
    select: { id: true, nombre: true, email: true, rol: true },
    orderBy: { nombre: "asc" },
  })

  return NextResponse.json(usuarios)
}
