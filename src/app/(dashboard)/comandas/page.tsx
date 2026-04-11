import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ComandasView } from "./comandas-view"

export default async function ComandasPage() {
  const session = await auth()
  if (!session) redirect("/login")
  if (!["ADMIN", "MESERO"].includes(session.user.rol)) redirect("/mesas")

  const [comandasRaw, meseros] = await Promise.all([
    prisma.comanda.findMany({
      where: {
        ...(session.user.rol === "MESERO" ? { meseroId: session.user.id } : {}),
        estado: { notIn: ["ENTREGADA" as const, "CANCELADA" as const] },
      },
      include: {
        items: { include: { producto: { select: { nombre: true, imagen: true } } } },
        mesero: { select: { id: true, nombre: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    session.user.rol === "ADMIN"
      ? prisma.usuario.findMany({
          where: { rol: "MESERO", activo: true },
          select: { id: true, nombre: true },
          orderBy: { nombre: "asc" },
        })
      : Promise.resolve([]),
  ])

  const comandas = comandasRaw.map((c) => ({
    ...c,
    total: c.total.toString(),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    items: c.items.map((i) => ({ ...i, precio: i.precio.toString() })),
  }))

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Comandas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {session.user.rol === "MESERO" ? "Tus órdenes asignadas" : "Pedidos de clientes en tiempo real"}
          </p>
        </div>
        <a
          href="/menu"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border px-3 h-8 text-sm font-medium hover:bg-muted transition-colors"
        >
          Ver menú del cliente ↗
        </a>
      </div>
      <ComandasView
        initialData={comandas}
        meseros={meseros}
        isAdmin={session.user.rol === "ADMIN"}
      />
    </div>
  )
}
