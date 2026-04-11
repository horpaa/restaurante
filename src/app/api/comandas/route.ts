import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { z } from "zod"

const createSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.enum(["EN_SITIO", "PARA_LLEVAR"]),
  mesa: z.string().optional(),
  nota: z.string().optional(),
  items: z.array(z.object({
    productoId: z.string(),
    cantidad: z.number().int().min(1),
    precio: z.number().min(0),
    nota: z.string().optional(),
  })).min(1),
})

function serializeComanda(c: {
  id: string; nombre: string; tipo: string; mesa: string | null; nota: string | null
  estado: string; meseroId: string | null; total: { toString(): string }; createdAt: Date; updatedAt: Date
  items: Array<{ id: string; cantidad: number; nota: string | null; precio: { toString(): string }; productoId: string; comandaId: string; producto: { nombre: string; imagen: string | null } }>
  mesero?: { id: string; nombre: string } | null
}) {
  return {
    ...c,
    total: c.total.toString(),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    items: c.items.map((i) => ({ ...i, precio: i.precio.toString() })),
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { nombre, tipo, mesa, nota, items } = parsed.data
  const total = items.reduce((sum, i) => sum + i.cantidad * i.precio, 0)

  const comanda = await prisma.comanda.create({
    data: {
      nombre,
      tipo,
      mesa,
      nota,
      total,
      items: {
        create: items.map((i) => ({
          productoId: i.productoId,
          cantidad: i.cantidad,
          precio: i.precio,
          nota: i.nota,
        })),
      },
    },
    include: {
      items: { include: { producto: { select: { nombre: true, imagen: true } } } },
    },
  })

  return NextResponse.json(serializeComanda(comanda), { status: 201 })
}

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (!["ADMIN", "MESERO"].includes(session.user.rol))
    return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const where = {
    ...(session.user.rol === "MESERO" ? { meseroId: session.user.id } : {}),
    estado: { notIn: ["ENTREGADA" as const, "CANCELADA" as const] },
  }

  const comandas = await prisma.comanda.findMany({
    where,
    include: {
      items: { include: { producto: { select: { nombre: true, imagen: true } } } },
      mesero: { select: { id: true, nombre: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  return NextResponse.json(comandas.map(serializeComanda))
}
