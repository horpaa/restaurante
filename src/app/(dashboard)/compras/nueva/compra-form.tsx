"use client"

import { useState } from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Trash2, Plus } from "lucide-react"
import { compraSchema, type CompraInput } from "@/lib/validations/compra"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Producto = { id: string; nombre: string; categoria: { nombre: string } }

function ItemRow({
  index,
  productos,
  control,
  register,
  errors,
  setValue,
  remove,
}: {
  index: number
  productos: Producto[]
  control: ReturnType<typeof useForm<CompraInput>>["control"]
  register: ReturnType<typeof useForm<CompraInput>>["register"]
  errors: ReturnType<typeof useForm<CompraInput>>["formState"]["errors"]
  setValue: ReturnType<typeof useForm<CompraInput>>["setValue"]
  remove: (i: number) => void
}) {
  const cantidad = useWatch({ control, name: `items.${index}.cantidad` }) ?? 0
  const precioUnit = useWatch({ control, name: `items.${index}.precioUnit` }) ?? 0
  const subtotal = Number(cantidad) * Number(precioUnit)

  const [productoValue, setProductoValue] = useState("")

  return (
    <div className="grid grid-cols-[1fr_80px_110px_90px_36px] gap-2 items-start">
      <div>
        <Select
          value={productoValue}
          onValueChange={(v) => {
            if (v) {
              setProductoValue(v)
              setValue(`items.${index}.productoId`, v)
            }
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar producto" />
          </SelectTrigger>
          <SelectContent>
            {productos.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.nombre}
                <span className="text-muted-foreground text-xs ml-1">({p.categoria.nombre})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.items?.[index]?.productoId && (
          <p className="text-xs text-destructive mt-0.5">{errors.items[index].productoId?.message}</p>
        )}
      </div>

      <div>
        <Input
          type="number"
          min={1}
          placeholder="Cant."
          {...register(`items.${index}.cantidad`, { valueAsNumber: true })}
        />
        {errors.items?.[index]?.cantidad && (
          <p className="text-xs text-destructive mt-0.5">{errors.items[index].cantidad?.message}</p>
        )}
      </div>

      <div>
        <Input
          type="number"
          step="0.01"
          min={0}
          placeholder="Precio unit."
          {...register(`items.${index}.precioUnit`, { valueAsNumber: true })}
        />
        {errors.items?.[index]?.precioUnit && (
          <p className="text-xs text-destructive mt-0.5">{errors.items[index].precioUnit?.message}</p>
        )}
      </div>

      <div className="flex items-center justify-end h-9 text-sm font-medium tabular-nums">
        ${isNaN(subtotal) ? "0.00" : subtotal.toFixed(2)}
      </div>

      <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
        <Trash2 className="h-4 w-4 text-muted-foreground" />
      </Button>
    </div>
  )
}

export function CompraForm({ productos }: { productos: Producto[] }) {
  const router = useRouter()

  const { register, handleSubmit, control, setValue, formState: { errors, isSubmitting } } =
    useForm<CompraInput>({
      resolver: zodResolver(compraSchema),
      defaultValues: { items: [{ productoId: "", cantidad: 1, precioUnit: 0 }] },
    })

  const { fields, append, remove } = useFieldArray({ control, name: "items" })

  const allItems = useWatch({ control, name: "items" }) ?? []
  const total = allItems.reduce((sum, item) => {
    const cant = Number(item?.cantidad) || 0
    const precio = Number(item?.precioUnit) || 0
    return sum + cant * precio
  }, 0)

  const onSubmit = async (data: CompraInput) => {
    const res = await fetch("/api/compras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error al registrar compra"); return }

    toast.success("Compra registrada — stock actualizado")
    router.push("/compras")
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Datos generales */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="proveedor">Proveedor (opcional)</Label>
          <Input id="proveedor" placeholder="Ej: Distribuidora López" {...register("proveedor")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="nota">Nota (opcional)</Label>
          <Input id="nota" placeholder="Observaciones..." {...register("nota")} />
        </div>
      </div>

      {/* Tabla de items */}
      <div className="space-y-2">
        <div className="grid grid-cols-[1fr_80px_110px_90px_36px] gap-2 px-0.5">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Producto</span>
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Cant.</span>
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Precio unit.</span>
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide text-right">Subtotal</span>
          <span />
        </div>

        <div className="space-y-2">
          {fields.map((field, index) => (
            <ItemRow
              key={field.id}
              index={index}
              productos={productos}
              control={control}
              register={register}
              errors={errors}
              setValue={setValue}
              remove={remove}
            />
          ))}
        </div>

        {errors.items?.root && (
          <p className="text-xs text-destructive">{errors.items.root.message}</p>
        )}
        {typeof errors.items?.message === "string" && (
          <p className="text-xs text-destructive">{errors.items.message}</p>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ productoId: "", cantidad: 1, precioUnit: 0 })}
        >
          <Plus className="h-4 w-4 mr-1" />
          Agregar producto
        </Button>
      </div>

      {/* Total */}
      <div className="flex justify-end border-t pt-4">
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Total de la compra</p>
          <p className="text-2xl font-bold">${total.toFixed(2)}</p>
        </div>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Registrando..." : "Registrar compra"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/compras")}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
