"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { movimientoSchema, type MovimientoInput } from "@/lib/validations/inventario"
import { useInventarioStore } from "@/store/useInventarioStore"
import { StockBadge } from "@/components/inventario/stock-badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

type Movimiento = {
  id: string
  tipo: string
  cantidad: number
  nota?: string | null
  fecha: string
}
type Producto = { id: string; nombre: string; stock: number; stockMinimo: number }

const tipoConfig = {
  ENTRADA: { label: "Entrada", class: "text-green-600" },
  SALIDA: { label: "Salida", class: "text-red-600" },
  AJUSTE: { label: "Ajuste", class: "text-blue-600" },
}

function formatFecha(iso: string) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso))
}

export function MovimientoView({
  producto,
  movimientosIniciales,
}: {
  producto: Producto
  movimientosIniciales: Movimiento[]
}) {
  const router = useRouter()
  const { updateStock } = useInventarioStore()
  const [stockActual, setStockActual] = useState(producto.stock)
  const [movimientos, setMovimientos] = useState(movimientosIniciales)

  const { register, handleSubmit, setValue, reset, formState: { errors, isSubmitting } } = useForm<MovimientoInput>({
    resolver: zodResolver(movimientoSchema),
    defaultValues: { cantidad: 1 },
  })

  const onSubmit = async (data: MovimientoInput) => {
    const res = await fetch(`/api/inventario/${producto.id}/movimiento`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error"); return }

    setStockActual(json.stockActual)
    updateStock(producto.id, json.stockActual)
    setMovimientos([{ ...json.movimiento, fecha: json.movimiento.fecha }, ...movimientos])
    toast.success("Movimiento registrado")
    reset({ cantidad: 1 })
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{producto.nombre}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground">Stock actual:</span>
            <StockBadge stock={stockActual} stockMinimo={producto.stockMinimo} />
          </div>
        </div>
        <button
          onClick={() => router.push("/inventario")}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Volver
        </button>
      </div>

      {/* Formulario */}
      <div className="border rounded-lg p-4 space-y-4">
        <h2 className="font-semibold">Registrar movimiento</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Tipo</Label>
              <Select onValueChange={(v) => setValue("tipo", v as MovimientoInput["tipo"])}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ENTRADA">Entrada (suma al stock)</SelectItem>
                  <SelectItem value="SALIDA">Salida (resta al stock)</SelectItem>
                  <SelectItem value="AJUSTE">Ajuste (stock absoluto)</SelectItem>
                </SelectContent>
              </Select>
              {errors.tipo && <p className="text-xs text-destructive">{errors.tipo.message}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="cantidad">Cantidad</Label>
              <Input id="cantidad" type="number" min={1} {...register("cantidad", { valueAsNumber: true })} />
              {errors.cantidad && <p className="text-xs text-destructive">{errors.cantidad.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="nota">Nota (opcional)</Label>
            <Textarea id="nota" placeholder="Ej: Compra a proveedor, merma, conteo físico..." {...register("nota")} rows={2} />
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Guardando..." : "Registrar"}
          </Button>
        </form>
      </div>

      {/* Historial */}
      <div>
        <h2 className="font-semibold mb-3">Historial reciente</h2>
        {movimientos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin movimientos registrados</p>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead>Nota</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movimientos.map((m) => {
                  const cfg = tipoConfig[m.tipo as keyof typeof tipoConfig]
                  return (
                    <TableRow key={m.id}>
                      <TableCell className={cn("font-medium", cfg.class)}>{cfg.label}</TableCell>
                      <TableCell className="text-right font-mono">{m.cantidad}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{m.nota ?? "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatFecha(m.fecha)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  )
}
