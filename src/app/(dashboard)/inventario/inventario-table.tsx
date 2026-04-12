"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useInventarioStore, type Producto } from "@/store/useInventarioStore"
import { StockBadge } from "@/components/inventario/stock-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Pencil, ArrowUpDown, Search, ImageOff, ChefHat, Wine, UtensilsCrossed } from "lucide-react"
import Image from "next/image"


export function InventarioTable({ initialData, isAdmin }: { initialData: Producto[]; isAdmin: boolean }) {
  const router = useRouter()
  const { productos, setProductos } = useInventarioStore()
  const [busqueda, setBusqueda] = useState("")
  const [soloAlerta, setSoloAlerta] = useState(false)

  useEffect(() => { setProductos(initialData) }, [initialData, setProductos])

  const filtrados = productos.filter((p) => {
    const matchBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.categoria.nombre.toLowerCase().includes(busqueda.toLowerCase())
    const matchAlerta = soloAlerta ? p.stock <= p.stockMinimo : true
    return matchBusqueda && matchAlerta
  })

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar producto o categoría..."
            className="pl-8"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <button
          onClick={() => setSoloAlerta(!soloAlerta)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 h-8 text-sm transition-colors ${
            soloAlerta ? "bg-yellow-50 border-yellow-300 text-yellow-700" : "hover:bg-muted"
          }`}
        >
          Solo alertas
        </button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12"></TableHead>
              <TableHead>Producto</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead className="text-center">Destino</TableHead>
              <TableHead className="text-center">Menú</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-center">Stock</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                  No hay productos
                </TableCell>
              </TableRow>
            )}
            {filtrados.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="w-12">
                  <div className="w-10 h-10 rounded-md border overflow-hidden bg-muted flex items-center justify-center">
                    {p.imagen ? (
                      <Image src={p.imagen} alt={p.nombre} width={40} height={40} className="object-cover w-full h-full" unoptimized />
                    ) : (
                      <ImageOff className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <p className="font-medium">{p.nombre}</p>
                  {p.descripcion && <p className="text-xs text-muted-foreground line-clamp-1 max-w-48">{p.descripcion}</p>}
                </TableCell>
                <TableCell className="text-muted-foreground">{p.categoria.nombre}</TableCell>
                <TableCell className="text-center">
                  {p.destino === "COCINA" ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded-full px-2 py-0.5">
                      <ChefHat className="h-3 w-3" /> Cocina
                    </span>
                  ) : p.destino === "COCTEL" ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-full px-2 py-0.5">
                      <Wine className="h-3 w-3" /> Cóctel
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5">
                      <Wine className="h-3 w-3" /> Bartender
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {p.enMenu ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
                      <UtensilsCrossed className="h-3 w-3" /> Sí
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">${Number(p.precio).toFixed(2)}</TableCell>
                <TableCell className="text-center">
                  <StockBadge stock={p.stock} stockMinimo={p.stockMinimo} />
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={p.activo ? "default" : "secondary"}>
                    {p.activo ? "Activo" : "Inactivo"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {isAdmin && (
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Movimiento de stock"
                        onClick={() => router.push(`/inventario/${p.id}/movimiento`)}
                      >
                        <ArrowUpDown className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.push(`/inventario/${p.id}`)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
