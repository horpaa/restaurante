import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { updateUsuarioSchema } from "@/lib/validations/usuario"
import bcrypt from "bcryptjs"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: { id: true, nombre: true, email: true, rol: true, activo: true, createdAt: true },
  })

  if (!usuario) return NextResponse.json({ error: "No encontrado" }, { status: 404 })
  return NextResponse.json(usuario)
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const parsed = updateUsuarioSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { nombre, email, password, rol, activo } = parsed.data

  const emailUsado = await prisma.usuario.findFirst({ where: { email, NOT: { id } } })
  if (emailUsado) return NextResponse.json({ error: "El email ya está en uso" }, { status: 409 })

  const data: Record<string, unknown> = { nombre, email, rol, activo }
  if (password) data.password = await bcrypt.hash(password, 12)

  const usuario = await prisma.usuario.update({
    where: { id },
    data,
    select: { id: true, nombre: true, email: true, rol: true, activo: true, createdAt: true },
  })

  return NextResponse.json(usuario)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params

  if (session.user.id === id) {
    return NextResponse.json({ error: "No puedes eliminarte a ti mismo" }, { status: 400 })
  }

  await prisma.usuario.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
