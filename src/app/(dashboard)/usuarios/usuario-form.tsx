"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { createUsuarioSchema, updateUsuarioSchema, type CreateUsuarioInput, type UpdateUsuarioInput } from "@/lib/validations/usuario"
import { useUsuarioStore, type Usuario } from "@/store/useUsuarioStore"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type Props = { usuario?: Usuario }

export function UsuarioForm({ usuario }: Props) {
  const router = useRouter()
  const { addUsuario, updateUsuario } = useUsuarioStore()
  const isEditing = !!usuario

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateUsuarioInput | UpdateUsuarioInput>({
    resolver: zodResolver(isEditing ? updateUsuarioSchema : createUsuarioSchema),
    defaultValues: isEditing
      ? { nombre: usuario.nombre, email: usuario.email, rol: usuario.rol, activo: usuario.activo, password: "" }
      : undefined,
  })

  const onSubmit = async (data: CreateUsuarioInput | UpdateUsuarioInput) => {
    const url = isEditing ? `/api/usuarios/${usuario.id}` : "/api/usuarios"
    const method = isEditing ? "PUT" : "POST"

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    const json = await res.json()

    if (!res.ok) {
      toast.error(json.error ?? "Error al guardar")
      return
    }

    if (isEditing) {
      updateUsuario(json)
      toast.success("Usuario actualizado")
    } else {
      addUsuario(json)
      toast.success("Usuario creado")
    }

    router.push("/usuarios")
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" placeholder="Juan García" {...register("nombre")} />
        {errors.nombre && <p className="text-xs text-destructive">{errors.nombre.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" placeholder="juan@restaurante.com" {...register("email")} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="password">
          {isEditing ? "Nueva contraseña (dejar en blanco para no cambiar)" : "Contraseña"}
        </Label>
        <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
      </div>

      <div className="space-y-1">
        <Label>Rol</Label>
        <Select
          defaultValue={usuario?.rol}
          onValueChange={(val) => setValue("rol", val as CreateUsuarioInput["rol"])}
        >
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar rol" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ADMIN">Administrador</SelectItem>
            <SelectItem value="CAJERO">Cajero</SelectItem>
            <SelectItem value="MESERO">Mesero</SelectItem>
            <SelectItem value="COCINERO">Cocinero</SelectItem>
            <SelectItem value="BARTENDER">Bartender</SelectItem>
            <SelectItem value="COCTEL">Cóctel</SelectItem>
          </SelectContent>
        </Select>
        {errors.rol && <p className="text-xs text-destructive">{errors.rol.message}</p>}
      </div>

      {isEditing && (
        <div className="space-y-1">
          <Label>Estado</Label>
          <Select
            defaultValue={usuario.activo ? "true" : "false"}
            onValueChange={(val) => setValue("activo" as keyof UpdateUsuarioInput, val === "true")}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Activo</SelectItem>
              <SelectItem value="false">Inactivo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear usuario"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/usuarios")}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
