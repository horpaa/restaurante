import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { mesaSchema } from "@/lib/validations/mesa"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const mesas = await prisma.mesa.findMany({
    orderBy: { numero: "asc" },
    include: {
      ordenes: {
        where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          estado: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      },
    },
  })

  return NextResponse.json(mesas)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const body = await req.json()
  const parsed = mesaSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const existe = await prisma.mesa.findUnique({ where: { numero: parsed.data.numero } })
  if (existe) return NextResponse.json({ error: "Ya existe una mesa con ese número" }, { status: 409 })

  const mesa = await prisma.mesa.create({ data: parsed.data })
  return NextResponse.json(mesa, { status: 201 })
}
