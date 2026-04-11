import { z } from "zod"

export const createUsuarioSchema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
  rol: z.enum(["ADMIN", "CAJERO", "MESERO", "COCINERO", "BARTENDER", "COCTEL"]),
})

export const updateUsuarioSchema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres").optional().or(z.literal("")),
  rol: z.enum(["ADMIN", "CAJERO", "MESERO", "COCINERO", "BARTENDER", "COCTEL"]),
  activo: z.boolean(),
})

export type CreateUsuarioInput = z.infer<typeof createUsuarioSchema>
export type UpdateUsuarioInput = z.infer<typeof updateUsuarioSchema>
