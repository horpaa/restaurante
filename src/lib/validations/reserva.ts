import { z } from "zod"

export const reservaSchema = z.object({
  mesaId:   z.string().min(1),
  cliente:  z.string().min(1, "Nombre del cliente requerido"),
  fecha:    z.string().min(1, "Fecha requerida"),
  personas: z.number().int().min(1, "Al menos 1 persona"),
  nota:     z.string().optional(),
})

export type ReservaInput = z.infer<typeof reservaSchema>
