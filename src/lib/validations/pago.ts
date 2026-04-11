import { z } from "zod"

export const pagoSchema = z.object({
  ordenId: z.string().min(1),
  metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA", "MIXTO"]),
  descuento: z.number().min(0).default(0),
  propina: z.number().min(0).default(0),
  montoEfectivo: z.number().min(0).default(0),
  montoTarjeta: z.number().min(0).default(0),
  montoTransferencia: z.number().min(0).default(0),
})

export type PagoInput = z.infer<typeof pagoSchema>
