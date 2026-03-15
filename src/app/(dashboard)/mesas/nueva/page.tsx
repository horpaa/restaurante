import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { MesaForm } from "@/components/mesas/mesa-form"

export default async function NuevaMesaPage() {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/mesas")

  return (
    <div className="max-w-sm">
      <h1 className="text-2xl font-bold mb-6">Nueva mesa</h1>
      <MesaForm />
    </div>
  )
}
