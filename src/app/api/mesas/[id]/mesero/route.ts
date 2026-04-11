import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

type Params = { params: Promise<{ id: string }> }

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN", "CAJERO"].includes(session.user.rol)) {
    return NextResponse.json({ error: "Prohibido" }, { status: 403 })
  }

  const { id } = await params
  const { meseroId } = await req.json()

  if (meseroId !== null && meseroId !== undefined) {
    const usuario = await prisma.usuario.findUnique({ where: { id: meseroId } })
    if (!usuario || usuario.rol !== "MESERO") {
      return NextResponse.json({ error: "Usuario no válido o no es mesero" }, { status: 400 })
    }
  }

  const mesa = await prisma.mesa.update({
    where: { id },
    data: { meseroId: meseroId ?? null },
    include: { mesero: { select: { id: true, nombre: true } } },
  })

  return NextResponse.json(mesa)
}
