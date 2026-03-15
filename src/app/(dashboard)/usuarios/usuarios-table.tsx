"use client"

import { useEffect } from "react"
import { useUsuarioStore, type Usuario } from "@/store/useUsuarioStore"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2 } from "lucide-react"

const rolColors: Record<string, string> = {
  ADMIN: "bg-red-100 text-red-700",
  CAJERO: "bg-blue-100 text-blue-700",
  MESERO: "bg-green-100 text-green-700",
  COCINERO: "bg-orange-100 text-orange-700",
}

const rolLabel: Record<string, string> = {
  ADMIN: "Administrador",
  CAJERO: "Cajero",
  MESERO: "Mesero",
  COCINERO: "Cocinero",
}

export function UsuariosTable({ initialData }: { initialData: Usuario[] }) {
  const router = useRouter()
  const { usuarios, setUsuarios, removeUsuario } = useUsuarioStore()

  useEffect(() => {
    setUsuarios(initialData)
  }, [initialData, setUsuarios])

  const handleDelete = async (id: string, nombre: string) => {
    if (!confirm(`¿Eliminar a ${nombre}? Esta acción no se puede deshacer.`)) return

    const res = await fetch(`/api/usuarios/${id}`, { method: "DELETE" })
    if (res.ok) {
      removeUsuario(id)
      toast.success("Usuario eliminado")
    } else {
      const data = await res.json()
      toast.error(data.error ?? "Error al eliminar")
    }
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {usuarios.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                No hay usuarios registrados
              </TableCell>
            </TableRow>
          )}
          {usuarios.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-medium">{u.nombre}</TableCell>
              <TableCell className="text-muted-foreground">{u.email}</TableCell>
              <TableCell>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${rolColors[u.rol]}`}
                >
                  {rolLabel[u.rol]}
                </span>
              </TableCell>
              <TableCell>
                <Badge variant={u.activo ? "default" : "secondary"}>
                  {u.activo ? "Activo" : "Inactivo"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => router.push(`/usuarios/${u.id}`)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDelete(u.id, u.nombre)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
