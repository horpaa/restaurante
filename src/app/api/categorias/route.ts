import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { categoriaSchema } from "@/lib/validations/inventario"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const categorias = await prisma.categoria.findMany({ orderBy: { nombre: "asc" } })
  return NextResponse.json(categorias)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN"].includes(session.user.rol)) return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const body = await req.json()
  const parsed = categoriaSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const existe = await prisma.categoria.findUnique({ where: { nombre: parsed.data.nombre } })
  if (existe) return NextResponse.json({ error: "Ya existe esa categoría" }, { status: 409 })

  const categoria = await prisma.categoria.create({ data: parsed.data })
  return NextResponse.json(categoria, { status: 201 })
}
