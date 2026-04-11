"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { reservaSchema, type ReservaInput } from "@/lib/validations/reserva"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

type Mesa = { id: string; numero: number; capacidad: number }

export function ReservaForm({ mesas, mesaIdInicial }: { mesas: Mesa[]; mesaIdInicial?: string }) {
  const router = useRouter()

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ReservaInput>({
    resolver: zodResolver(reservaSchema),
    defaultValues: { mesaId: mesaIdInicial ?? "", personas: 2 },
  })

  const onSubmit = async (data: ReservaInput) => {
    const res = await fetch("/api/reservas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error al crear reserva"); return }
    toast.success(`Reserva creada para ${data.cliente}`)
    router.push("/mesas/reservas")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="mesaId">Mesa</Label>
        <select
          id="mesaId"
          {...register("mesaId")}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">Seleccionar mesa</option>
          {mesas.map((m) => (
            <option key={m.id} value={m.id}>
              Mesa {m.numero} ({m.capacidad} personas)
            </option>
          ))}
        </select>
        {errors.mesaId && <p className="text-xs text-destructive">{errors.mesaId.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="cliente">Nombre del cliente</Label>
        <Input id="cliente" placeholder="Ej. Juan García" {...register("cliente")} />
        {errors.cliente && <p className="text-xs text-destructive">{errors.cliente.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="fecha">Fecha y hora</Label>
        <Input id="fecha" type="datetime-local" {...register("fecha")} />
        {errors.fecha && <p className="text-xs text-destructive">{errors.fecha.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="personas">Número de personas</Label>
        <Input
          id="personas" type="number" min={1}
          {...register("personas", { valueAsNumber: true })}
        />
        {errors.personas && <p className="text-xs text-destructive">{errors.personas.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="nota">Nota (opcional)</Label>
        <textarea
          id="nota"
          rows={2}
          placeholder="Alergias, peticiones especiales..."
          {...register("nota")}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : "Crear reserva"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/mesas/reservas")}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
