import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { MesaForm } from "@/components/mesas/mesa-form"

export default async function EditarMesaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/mesas")

  const { id } = await params
  const mesa = await prisma.mesa.findUnique({ where: { id }, select: { id: true, numero: true, capacidad: true } })
  if (!mesa) notFound()

  return (
    <div className="max-w-sm">
      <h1 className="text-2xl font-bold mb-6">Editar mesa {mesa.numero}</h1>
      <MesaForm mesa={mesa} />
    </div>
  )
}
