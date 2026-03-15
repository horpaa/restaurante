import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { UsuarioForm } from "../usuario-form"

export default async function NuevoUsuarioPage() {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/mesas")

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold mb-6">Nuevo usuario</h1>
      <UsuarioForm />
    </div>
  )
}
