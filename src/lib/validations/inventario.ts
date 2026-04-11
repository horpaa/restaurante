import { z } from "zod"

export const productoSchema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  categoriaId: z.string().min(1, "Selecciona una categoría"),
  precio: z.number().min(0, "Precio no puede ser negativo"),
  descripcion: z.string().optional(),
  imagen: z.string().optional(),
  stock: z.number().int().min(0, "Stock no puede ser negativo"),
  stockMinimo: z.number().int().min(0),
  destino: z.enum(["COCINA", "BARTENDER", "COCTEL"]),
  enMenu: z.boolean(),
  activo: z.boolean(),
})

export const movimientoSchema = z.object({
  tipo: z.enum(["ENTRADA", "SALIDA", "AJUSTE"]),
  cantidad: z.number().int().min(1, "Mínimo 1"),
  nota: z.string().optional(),
})

export const categoriaSchema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
})

export type ProductoInput = z.infer<typeof productoSchema>
export type MovimientoInput = z.infer<typeof movimientoSchema>
export type CategoriaInput = z.infer<typeof categoriaSchema>
