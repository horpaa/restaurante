import { z } from "zod"

export const addItemSchema = z.object({
  productoId: z.string().min(1),
  cantidad: z.number().int().min(1),
  nota: z.string().optional(),
})

export const updateItemSchema = z.object({
  cantidad: z.number().int().min(0),
  nota: z.string().optional(),
})

export type AddItemInput = z.infer<typeof addItemSchema>
export type UpdateItemInput = z.infer<typeof updateItemSchema>
