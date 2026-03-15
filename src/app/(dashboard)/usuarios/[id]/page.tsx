import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { UsuarioForm } from "../usuario-form"

export default async function EditarUsuarioPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/mesas")

  const { id } = await params
  const raw = await prisma.usuario.findUnique({
    where: { id },
    select: { id: true, nombre: true, email: true, rol: true, activo: true, createdAt: true },
  })
  const usuario = raw ? { ...raw, createdAt: raw.createdAt.toISOString() } : null

  if (!usuario) notFound()

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Editar usuario</h1>
      <UsuarioForm usuario={usuario} />
    </div>
  )
}
