"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { mesaSchema, type MesaInput } from "@/lib/validations/mesa"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"

type Props = { mesa?: { id: string; numero: number; capacidad: number } }

export function MesaForm({ mesa }: Props) {
  const router = useRouter()
  const isEditing = !!mesa
  const [deleting, setDeleting] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<MesaInput>({
    resolver: zodResolver(mesaSchema),
    defaultValues: mesa ? { numero: mesa.numero, capacidad: mesa.capacidad } : undefined,
  })

  const onSubmit = async (data: MesaInput) => {
    const url = isEditing ? `/api/mesas/${mesa.id}` : "/api/mesas"
    const method = isEditing ? "PUT" : "POST"

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    const json = await res.json()

    if (!res.ok) { toast.error(json.error ?? "Error al guardar"); return }

    toast.success(isEditing ? "Mesa actualizada" : "Mesa creada")
    router.push("/mesas")
    router.refresh()
  }

  const eliminarMesa = async () => {
    if (!mesa) return
    if (!confirm(`¿Eliminar la Mesa ${mesa.numero}? Esta acción no se puede deshacer.`)) return
    setDeleting(true)
    const res = await fetch(`/api/mesas/${mesa.id}`, { method: "DELETE" })
    const json = await res.json()
    setDeleting(false)
    if (!res.ok) { toast.error(json.error ?? "Error al eliminar"); return }
    toast.success(`Mesa ${mesa.numero} eliminada`)
    router.push("/mesas")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="numero">Número de mesa</Label>
        <Input id="numero" type="number" min={1} {...register("numero", { valueAsNumber: true })} />
        {errors.numero && <p className="text-xs text-destructive">{errors.numero.message}</p>}
      </div>
      <div className="space-y-1">
        <Label htmlFor="capacidad">Capacidad (personas)</Label>
        <Input id="capacidad" type="number" min={1} {...register("capacidad", { valueAsNumber: true })} />
        {errors.capacidad && <p className="text-xs text-destructive">{errors.capacidad.message}</p>}
      </div>
      <div className="flex items-center justify-between pt-2">
        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear mesa"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/mesas")}>
            Cancelar
          </Button>
        </div>
        {isEditing && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={deleting}
            onClick={eliminarMesa}
          >
            <Trash2 className="h-4 w-4 mr-1.5" />
            {deleting ? "Eliminando..." : "Eliminar mesa"}
          </Button>
        )}
      </div>
    </form>
  )
}
