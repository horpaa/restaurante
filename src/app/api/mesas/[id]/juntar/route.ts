import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

type Params = { params: Promise<{ id: string }> }

// Unir mesa secundaria a esta mesa (primaria)
export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const { mesaSecundariaId } = await req.json()

  if (!mesaSecundariaId) return NextResponse.json({ error: "mesaSecundariaId requerido" }, { status: 400 })
  if (mesaSecundariaId === id) return NextResponse.json({ error: "Una mesa no puede unirse a sí misma" }, { status: 400 })

  const [primaria, secundaria] = await Promise.all([
    prisma.mesa.findUnique({ where: { id } }),
    prisma.mesa.findUnique({ where: { id: mesaSecundariaId } }),
  ])

  if (!primaria) return NextResponse.json({ error: "Mesa principal no encontrada" }, { status: 404 })
  if (!secundaria) return NextResponse.json({ error: "Mesa secundaria no encontrada" }, { status: 404 })
  if (secundaria.estado !== "LIBRE") return NextResponse.json({ error: "La mesa secundaria debe estar libre" }, { status: 409 })
  if (secundaria.mesaPrincipalId) return NextResponse.json({ error: "La mesa secundaria ya está unida a otra" }, { status: 409 })
  if (primaria.mesaPrincipalId) return NextResponse.json({ error: "Esta mesa ya es secundaria de otra" }, { status: 409 })

  const [updatedSecundaria] = await prisma.$transaction([
    prisma.mesa.update({
      where: { id: mesaSecundariaId },
      data: { mesaPrincipalId: id, estado: "OCUPADA" },
    }),
  ])

  return NextResponse.json({ secundaria: updatedSecundaria })
}

// Separar una mesa secundaria de esta mesa (primaria)
export async function DELETE(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const { mesaSecundariaId } = await req.json()

  if (!mesaSecundariaId) return NextResponse.json({ error: "mesaSecundariaId requerido" }, { status: 400 })

  const secundaria = await prisma.mesa.findUnique({ where: { id: mesaSecundariaId } })
  if (!secundaria || secundaria.mesaPrincipalId !== id) {
    return NextResponse.json({ error: "La mesa no es secundaria de esta" }, { status: 400 })
  }

  const updated = await prisma.mesa.update({
    where: { id: mesaSecundariaId },
    data: { mesaPrincipalId: null, estado: "LIBRE" },
  })

  return NextResponse.json({ secundaria: updated })
}
