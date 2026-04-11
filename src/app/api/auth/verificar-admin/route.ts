import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import bcrypt from "bcryptjs"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { email, password } = await req.json()
  if (!email || !password) {
    return NextResponse.json({ error: "Email y contraseña requeridos" }, { status: 400 })
  }

  const admin = await prisma.usuario.findUnique({
    where: { email, activo: true },
    select: { rol: true, password: true },
  })

  if (!admin || admin.rol !== "ADMIN") {
    return NextResponse.json({ error: "Credenciales incorrectas" }, { status: 401 })
  }

  const valid = await bcrypt.compare(password, admin.password)
  if (!valid) {
    return NextResponse.json({ error: "Credenciales incorrectas" }, { status: 401 })
  }

  return NextResponse.json({ ok: true })
}
