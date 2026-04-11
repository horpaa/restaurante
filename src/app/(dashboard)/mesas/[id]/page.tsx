import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { MesaDetalle } from "@/components/mesas/mesa-detalle"

export default async function MesaDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) redirect("/login")

  const { id } = await params

  const [mesaRaw, categoriasRaw, meseros, mesasLibres] = await Promise.all([
    prisma.mesa.findUnique({
      where: { id },
      include: {
        mesero: { select: { id: true, nombre: true } },
        mesaPrincipal: { select: { id: true, numero: true } },
        mesasSecundarias: { select: { id: true, numero: true, capacidad: true } },
        ordenes: {
          where: { estado: { in: ["ABIERTA", "EN_PROCESO", "LISTA"] } },
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            usuario: { select: { nombre: true } },
            items: {
              include: { producto: { select: { id: true, nombre: true } } },
              orderBy: { id: "asc" },
            },
          },
        },
        reservas: {
          where: { estado: { in: ["PENDIENTE", "CONFIRMADA"] } },
          orderBy: { fecha: "asc" },
        },
      },
    }),
    prisma.categoria.findMany({
      include: {
        productos: {
          where: { activo: true },
          orderBy: { nombre: "asc" },
          select: { id: true, nombre: true, precio: true },
        },
      },
      orderBy: { nombre: "asc" },
    }),
    prisma.usuario.findMany({
      where: { rol: "MESERO", activo: true },
      select: { id: true, nombre: true },
      orderBy: { nombre: "asc" },
    }),
    prisma.mesa.findMany({
      where: {
        estado: "LIBRE",
        NOT: { id },
        mesaPrincipalId: null,
        mesasSecundarias: { none: {} },
      },
      select: { id: true, numero: true, capacidad: true },
      orderBy: { numero: "asc" },
    }),
  ])

  if (!mesaRaw) notFound()

  const mesa = {
    id: mesaRaw.id,
    numero: mesaRaw.numero,
    capacidad: mesaRaw.capacidad,
    estado: mesaRaw.estado,
    meseroId: mesaRaw.meseroId,
    mesero: mesaRaw.mesero,
    mesaPrincipalId: mesaRaw.mesaPrincipalId,
    mesaPrincipal: mesaRaw.mesaPrincipal,
    mesasSecundarias: mesaRaw.mesasSecundarias,
  }

  const ordenRaw = mesaRaw.ordenes[0] ?? null
  const orden = ordenRaw
    ? {
        ...ordenRaw,
        createdAt: ordenRaw.createdAt.toISOString(),
        updatedAt: ordenRaw.updatedAt.toISOString(),
        items: ordenRaw.items.map((i) => ({ ...i, precio: i.precio.toString() })),
      }
    : null

  const categorias = categoriasRaw.map((c) => ({
    ...c,
    productos: c.productos.map((p) => ({ ...p, precio: Number(p.precio) })),
  }))

  const reservas = mesaRaw.reservas.map((r) => ({
    ...r,
    fecha: r.fecha.toISOString(),
  }))

  return (
    <MesaDetalle
      mesa={mesa}
      ordenInicial={orden}
      categorias={categorias}
      rol={session.user.rol}
      meseros={meseros}
      mesasLibres={mesasLibres}
      reservas={reservas}
    />
  )
}
