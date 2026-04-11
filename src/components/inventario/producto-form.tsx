"use client"

import { useState, useRef } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ImagePlus, X, UtensilsCrossed } from "lucide-react"
import { productoSchema, type ProductoInput } from "@/lib/validations/inventario"
import { useInventarioStore, type Producto, type Categoria } from "@/store/useInventarioStore"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import Image from "next/image"
import { cn } from "@/lib/utils"

type Props = { producto?: Producto; categorias: Categoria[] }

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

export function ProductoForm({ producto, categorias }: Props) {
  const router = useRouter()
  const { addProducto, updateProducto } = useInventarioStore()
  const isEditing = !!producto

  const [categoriaValue, setCategoriaValue] = useState(producto?.categoriaId ?? "" as string)
  const [destinoValue, setDestinoValue] = useState<"COCINA" | "BARTENDER" | "COCTEL">(
    producto?.destino === "BARRA" ? "BARTENDER" : ((producto?.destino ?? "COCINA") as "COCINA" | "BARTENDER" | "COCTEL")
  )
  const [enMenuValue, setEnMenuValue] = useState(producto?.enMenu ?? false)
  const [activoValue, setActivoValue] = useState(producto ? (producto.activo ? "true" : "false") : "true")
  const [preview, setPreview] = useState<string | null>(producto?.imagen ?? null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<ProductoInput>({
    resolver: zodResolver(productoSchema),
    defaultValues: producto
      ? {
          nombre: producto.nombre,
          categoriaId: producto.categoriaId,
          precio: Number(producto.precio),
          imagen: producto.imagen ?? undefined,
          descripcion: producto.descripcion ?? undefined,
          stock: producto.stock,
          stockMinimo: producto.stockMinimo,
          destino: (producto.destino === "BARRA" ? "BARTENDER" : producto.destino) as "COCINA" | "BARTENDER" | "COCTEL",
          enMenu: producto.enMenu,
          activo: producto.activo,
        }
      : { activo: true, stock: 0, stockMinimo: 5, precio: 0, destino: "COCINA" as "COCINA" | "BARTENDER" | "COCTEL", enMenu: false },
  })

  const uploadFile = async (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Solo se permiten imágenes JPG, PNG o WebP")
      return
    }

    setPreview(URL.createObjectURL(file))
    setUploading(true)

    const formData = new FormData()
    formData.append("file", file)

    const res = await fetch("/api/upload", { method: "POST", body: formData })
    const json = await res.json()
    setUploading(false)

    if (!res.ok) {
      toast.error(json.error ?? "Error al subir imagen")
      setPreview(producto?.imagen ?? null)
      return
    }

    setValue("imagen", json.url)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadFile(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) uploadFile(file)
  }

  const handleRemoveImage = () => {
    setPreview(null)
    setValue("imagen", undefined)
    if (fileRef.current) fileRef.current.value = ""
  }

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
      {/* Imagen */}
      <div className="space-y-1">
        <Label>Imagen</Label>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        {preview ? (
          <div
            className={cn(
              "relative w-full h-48 rounded-lg border-2 overflow-hidden bg-muted transition-colors",
              dragging ? "border-primary border-dashed" : "border-transparent"
            )}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
          >
            <Image src={preview} alt="Preview" fill className="object-cover" unoptimized />
            {uploading && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="text-white text-sm font-medium">Subiendo...</span>
              </div>
            )}
            {dragging && !uploading && (
              <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                <span className="text-primary text-sm font-medium">Suelta para cambiar</span>
              </div>
            )}
            {!uploading && !dragging && (
              <div className="absolute top-2 right-2 flex gap-1">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-md bg-black/60 px-2 py-1 text-xs text-white hover:bg-black/80"
                >
                  Cambiar
                </button>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div
            onClick={() => fileRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            className={cn(
              "w-full h-36 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors",
              dragging
                ? "border-primary bg-primary/5 text-primary"
                : "border-muted-foreground/25 text-muted-foreground hover:border-primary hover:text-primary"
            )}
          >
            <ImagePlus className="h-8 w-8" />
            <div className="text-center">
              <p className="text-sm font-medium">
                {dragging ? "Suelta la imagen aquí" : "Arrastra una imagen o haz clic"}
              </p>
              <p className="text-xs">JPG, PNG o WebP · Máx. 5MB</p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" placeholder="Ej: Arrachera a la parrilla" {...register("nombre")} />
        {errors.nombre && <p className="text-xs text-destructive">{errors.nombre.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="descripcion">Descripción</Label>
        <Textarea
          id="descripcion"
          placeholder="Ej: Corte de res marinado con hierbas, acompañado de guacamole..."
          rows={3}
          {...register("descripcion")}
        />
      </div>

      <div className="space-y-1">
        <Label>Categoría</Label>
        <Select value={categoriaValue} onValueChange={(v) => { if (v) { setCategoriaValue(v); setValue("categoriaId", v) } }}>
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

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Destino</Label>
          <Select value={destinoValue} onValueChange={(v) => { if (v === "COCINA" || v === "BARTENDER" || v === "COCTEL") { setDestinoValue(v as "COCINA" | "BARTENDER" | "COCTEL"); setValue("destino", v as "COCINA" | "BARTENDER" | "COCTEL") } }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="COCINA">Cocina</SelectItem>
              <SelectItem value="BARTENDER">Bartender</SelectItem>
              <SelectItem value="COCTEL">Cóctel</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Aparece en menú</Label>
          <button
            type="button"
            onClick={() => { const v = !enMenuValue; setEnMenuValue(v); setValue("enMenu", v) }}
            className={cn(
              "flex items-center gap-2 w-full rounded-md border px-3 h-9 text-sm font-medium transition-colors",
              enMenuValue
                ? "bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
                : "bg-muted/50 border-input text-muted-foreground hover:bg-muted"
            )}
          >
            <UtensilsCrossed className="h-4 w-4" />
            {enMenuValue ? "Sí, en el menú" : "No en el menú"}
          </button>
        </div>
      </div>

      {isEditing && (
        <div className="space-y-1">
          <Label>Estado</Label>
          <Select value={activoValue} onValueChange={(v) => { if (v) { setActivoValue(v); setValue("activo", v === "true") } }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Activo</SelectItem>
              <SelectItem value="false">Inactivo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting || uploading}>
          {isSubmitting ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear producto"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/inventario")}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
