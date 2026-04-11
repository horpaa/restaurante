import { z } from "zod"

export const compraItemSchema = z.object({
  productoId: z.string().min(1, "Selecciona un producto"),
  cantidad: z.number().int().min(1, "Mínimo 1"),
  precioUnit: z.number().min(0, "El precio no puede ser negativo"),
})

export const compraSchema = z.object({
  proveedor: z.string().optional(),
  nota: z.string().optional(),
  items: z.array(compraItemSchema).min(1, "Agrega al menos un producto"),
})

export type CompraInput = z.infer<typeof compraSchema>
export type CompraItemInput = z.infer<typeof compraItemSchema>
