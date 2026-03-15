"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { productoSchema, type ProductoInput } from "@/lib/validations/inventario"
import { useInventarioStore, type Producto, type Categoria } from "@/store/useInventarioStore"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Props = { producto?: Producto; categorias: Categoria[] }

export function ProductoForm({ producto, categorias }: Props) {
  const router = useRouter()
  const { addProducto, updateProducto } = useInventarioStore()
  const isEditing = !!producto

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<ProductoInput>({
    resolver: zodResolver(productoSchema),
    defaultValues: producto
      ? {
          nombre: producto.nombre,
          categoriaId: producto.categoriaId,
          precio: Number(producto.precio),
          stock: producto.stock,
          stockMinimo: producto.stockMinimo,
          activo: producto.activo,
        }
      : { activo: true, stock: 0, stockMinimo: 5, precio: 0 },
  })

  const onSubmit = async (data: ProductoInput) => {
    const url = isEditing ? `/api/inventario/${producto.id}` : "/api/inventario"
    const method = isEditing ? "PUT" : "POST"

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    const json = await res.json()

    if (!res.ok) { toast.error(json.error ?? "Error al guardar"); return }

    if (isEditing) { updateProducto(json); toast.success("Producto actualizado") }
    else { addProducto(json); toast.success("Producto creado") }

    router.push("/inventario")
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" placeholder="Ej: Arrachera a la parrilla" {...register("nombre")} />
        {errors.nombre && <p className="text-xs text-destructive">{errors.nombre.message}</p>}
      </div>

      <div className="space-y-1">
        <Label>Categoría</Label>
        <Select defaultValue={producto?.categoriaId ?? undefined} onValueChange={(v) => v && setValue("categoriaId", v)}>
          <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
          <SelectContent>
            {categorias.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.categoriaId && <p className="text-xs text-destructive">{errors.categoriaId.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor="precio">Precio ($)</Label>
          <Input id="precio" type="number" step="0.01" min="0" {...register("precio", { valueAsNumber: true })} />
          {errors.precio && <p className="text-xs text-destructive">{errors.precio.message}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="stock">Stock inicial</Label>
          <Input id="stock" type="number" min="0" {...register("stock", { valueAsNumber: true })} />
          {errors.stock && <p className="text-xs text-destructive">{errors.stock.message}</p>}
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="stockMinimo">Stock mínimo (alerta)</Label>
        <Input id="stockMinimo" type="number" min="0" {...register("stockMinimo", { valueAsNumber: true })} />
        {errors.stockMinimo && <p className="text-xs text-destructive">{errors.stockMinimo.message}</p>}
      </div>

      {isEditing && (
        <div className="space-y-1">
          <Label>Estado</Label>
          <Select defaultValue={producto.activo ? "true" : "false"} onValueChange={(v) => setValue("activo", v === "true")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Activo</SelectItem>
              <SelectItem value="false">Inactivo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear producto"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/inventario")}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
