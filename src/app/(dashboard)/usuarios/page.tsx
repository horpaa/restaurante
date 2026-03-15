import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Plus } from "lucide-react"
import { UsuariosTable } from "./usuarios-table"

export default async function UsuariosPage() {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/mesas")

  const usuarios = await prisma.usuario.findMany({
    select: { id: true, nombre: true, email: true, rol: true, activo: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  })

  const data = usuarios.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Usuarios</h1>
        <Link
          href="/usuarios/nuevo"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 h-8 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
        >
          <Plus className="h-4 w-4" />
          Nuevo usuario
        </Link>
      </div>
      <UsuariosTable initialData={data} />
    </div>
  )
}
