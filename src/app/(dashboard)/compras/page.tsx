import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Plus } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

function formatFecha(iso: string) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso))
}

export default async function ComprasPage() {
  const session = await auth()
  if (session?.user.rol !== "ADMIN") redirect("/mesas")

  const compras = await prisma.compra.findMany({
    include: {
      items: {
        include: { producto: { select: { nombre: true } } },
      },
    },
    orderBy: { fecha: "desc" },
  })

  const isAdmin = session.user.rol === "ADMIN"

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Compras</h1>
        {isAdmin && (
          <Link
            href="/compras/nueva"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 h-8 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
          >
            <Plus className="h-4 w-4" />
            Nueva compra
          </Link>
        )}
      </div>

      {compras.length === 0 ? (
        <div className="border rounded-lg p-12 text-center text-muted-foreground">
          No hay compras registradas
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead className="text-center">Productos</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Nota</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {compras.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {formatFecha(c.fecha.toISOString())}
                  </TableCell>
                  <TableCell className="font-medium">
                    {c.proveedor ?? <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="text-sm">
                      <span className="font-medium">{c.items.length}</span>
                      <span className="text-muted-foreground ml-1">
                        {c.items.length === 1 ? "producto" : "productos"}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {c.items.map((i) => i.producto.nombre).join(", ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${Number(c.total).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {c.nota ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
