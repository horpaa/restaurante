import { z } from "zod"

export const pagoSchema = z.object({
  ordenId: z.string().min(1),
  metodo: z.enum(["EFECTIVO", "TARJETA", "MIXTO"]),
  descuento: z.number().min(0).default(0),
  propina: z.number().min(0).default(0),
  montoEfectivo: z.number().min(0).default(0), // usado en EFECTIVO y MIXTO
})

export type PagoInput = z.infer<typeof pagoSchema>
