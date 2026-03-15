import { z } from "zod"

export const mesaSchema = z.object({
  numero: z.number().int().min(1, "Número requerido"),
  capacidad: z.number().int().min(1, "Capacidad mínima 1"),
})

export type MesaInput = z.infer<typeof mesaSchema>
