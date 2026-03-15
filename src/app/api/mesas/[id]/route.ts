import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { mesaSchema } from "@/lib/validations/mesa"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { id } = await params
  const mesa = await prisma.mesa.findUnique({
    where: { id },
    include: {
      ordenes: {
        where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] } },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          items: {
            include: { producto: { select: { id: true, nombre: true } } },
            orderBy: { id: "asc" },
          },
        },
      },
    },
  })

  if (!mesa) return NextResponse.json({ error: "No encontrada" }, { status: 404 })
  return NextResponse.json(mesa)
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const { id } = await params
  const body = await req.json()
  const parsed = mesaSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const numeroUsado = await prisma.mesa.findFirst({ where: { numero: parsed.data.numero, NOT: { id } } })
  if (numeroUsado) return NextResponse.json({ error: "Ya existe una mesa con ese número" }, { status: 409 })

  const mesa = await prisma.mesa.update({ where: { id }, data: parsed.data })
  return NextResponse.json(mesa)
}
