import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { z } from "zod"

const filaSchema = z.object({
  nombre:      z.string().min(1, "Nombre requerido"),
  categoria:   z.string().min(1, "Categoría requerida"),
  precio:      z.number().min(0, "Precio inválido"),
  stock:       z.number().int().min(0, "Stock inválido"),
  stockMinimo: z.number().int().min(0, "Stock mínimo inválido"),
  destino:     z.enum(["COCINA", "BARTENDER", "COCTEL"]),
  descripcion: z.string().optional(),
  enMenu:      z.boolean(),
})

type Fila = z.infer<typeof filaSchema>

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "ADMIN") return NextResponse.json({ error: "Prohibido" }, { status: 403 })

  const body = await req.json() as { rows: unknown[] }
  if (!Array.isArray(body.rows) || body.rows.length === 0) {
    return NextResponse.json({ error: "No se recibieron filas" }, { status: 400 })
  }

  // Caché de categorías para no hacer N consultas
  const categoriasCache = new Map<string, string>()

  const importados: string[] = []
  const errores: { fila: number; nombre: string; error: string }[] = []

  for (let i = 0; i < body.rows.length; i++) {
    const raw = body.rows[i] as Record<string, unknown>
    const fila = i + 2 // +2 porque la fila 1 es el encabezado

    const parsed = filaSchema.safeParse(raw)
    if (!parsed.success) {
      const msg = parsed.error.issues.map((e) => e.message).join(", ")
      errores.push({ fila, nombre: String(raw.nombre ?? "—"), error: msg })
      continue
    }

    const data: Fila = parsed.data

    try {
      // Obtener o crear categoría
      const nombreCat = data.categoria.trim()
      let categoriaId = categoriasCache.get(nombreCat.toLowerCase())

      if (!categoriaId) {
        const cat = await prisma.categoria.upsert({
          where: { nombre: nombreCat },
          update: {},
          create: { nombre: nombreCat },
        })
        categoriaId = cat.id
        categoriasCache.set(nombreCat.toLowerCase(), cat.id)
      }

      await prisma.producto.create({
        data: {
          nombre:      data.nombre.trim(),
          categoriaId,
          precio:      data.precio,
          stock:       data.stock,
          stockMinimo: data.stockMinimo,
          destino:     data.destino,
          descripcion: data.descripcion?.trim() || null,
          enMenu:      data.enMenu,
          activo:      true,
        },
      })

      importados.push(data.nombre)
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message.includes("Unique")
        ? "Ya existe un producto con ese nombre"
        : "Error al insertar"
      errores.push({ fila, nombre: data.nombre, error: msg })
    }
  }

  return NextResponse.json({ importados: importados.length, errores })
}
