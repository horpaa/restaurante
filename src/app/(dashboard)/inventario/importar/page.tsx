"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Upload, FileSpreadsheet, Download, AlertCircle, CheckCircle2, ArrowLeft, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type FilaPreview = {
  nombre: string
  categoria: string
  precio: number
  stock: number
  stockMinimo: number
  destino: string
  descripcion: string
  enMenu: boolean
}

type Resultado = {
  importados: number
  errores: { fila: number; nombre: string; error: string }[]
}

const COLUMNAS = ["nombre", "categoria", "precio", "stock", "stockMinimo", "destino", "descripcion", "enMenu"]
const PLANTILLA_ROWS = [
  ["Caldo de mariscos", "Sopas", "85.00", "20", "5", "COCINA", "Caldo tradicional de la casa", "true"],
  ["Mojarra frita", "Platos fuertes", "120.00", "15", "5", "COCINA", "", "true"],
  ["Margarita clásica", "Cócteles", "65.00", "50", "10", "COCTEL", "Con sal o sin sal", "true"],
  ["Cuba libre", "Bebidas", "55.00", "50", "10", "BARTENDER", "", "false"],
]

function parsearCSV(texto: string): Record<string, unknown>[] {
  const lineas = texto.split(/\r?\n/).filter((l) => l.trim())
  if (lineas.length < 2) return []

  const encabezados = lineas[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))

  return lineas.slice(1).map((linea) => {
    // Parser simple: respeta comillas dobles
    const valores: string[] = []
    let actual = ""
    let enComilla = false
    for (const ch of linea) {
      if (ch === '"') { enComilla = !enComilla }
      else if (ch === "," && !enComilla) { valores.push(actual.trim()); actual = "" }
      else { actual += ch }
    }
    valores.push(actual.trim())

    const fila: Record<string, unknown> = {}
    encabezados.forEach((h, i) => {
      const val = valores[i] ?? ""
      if (h === "precio")      fila[h] = parseFloat(val) || 0
      else if (h === "stock" || h === "stockMinimo") fila[h] = parseInt(val, 10) || 0
      else if (h === "enMenu") fila[h] = val.toLowerCase() === "true"
      else fila[h] = val
    })
    return fila
  })
}

function descargarPlantilla() {
  const contenido = [COLUMNAS.join(","), ...PLANTILLA_ROWS.map((r) => r.join(","))].join("\n")
  const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "plantilla-inventario.csv"
  a.click()
  URL.revokeObjectURL(url)
}

export default function ImportarInventarioPage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [archivo, setArchivo] = useState<string | null>(null)
  const [filas, setFilas] = useState<FilaPreview[]>([])
  const [loading, setLoading] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  const procesarArchivo = (file: File) => {
    if (!file.name.endsWith(".csv")) {
      toast.error("Solo se permiten archivos .csv")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const texto = e.target?.result as string
      const parsed = parsearCSV(texto)
      if (parsed.length === 0) {
        toast.error("El archivo está vacío o no tiene el formato correcto")
        return
      }
      setArchivo(file.name)
      setFilas(parsed as unknown as FilaPreview[])
      setResultado(null)
    }
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) procesarArchivo(file)
  }

  const handleImportar = async () => {
    if (filas.length === 0) return
    setLoading(true)
    const res = await fetch("/api/inventario/importar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: filas }),
    })
    const json = await res.json()
    setLoading(false)
    if (!res.ok) { toast.error(json.error ?? "Error al importar"); return }
    setResultado(json)
    if (json.importados > 0) toast.success(`${json.importados} producto${json.importados !== 1 ? "s" : ""} importado${json.importados !== 1 ? "s" : ""}`)
    if (json.errores.length > 0) toast.warning(`${json.errores.length} fila${json.errores.length !== 1 ? "s" : ""} con errores`)
  }

  const limpiar = () => {
    setArchivo(null)
    setFilas([])
    setResultado(null)
    if (fileRef.current) fileRef.current.value = ""
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Encabezado */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/inventario")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Importar inventario</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Carga masiva de productos desde un archivo CSV</p>
        </div>
      </div>

      {/* Instrucciones + plantilla */}
      <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold">Formato requerido</p>
            <p className="text-sm text-muted-foreground">
              El CSV debe tener estas columnas en la primera fila:
            </p>
            <div className="flex flex-wrap gap-1 mt-1">
              {COLUMNAS.map((c) => (
                <code key={c} className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">{c}</code>
              ))}
            </div>
            <ul className="text-xs text-muted-foreground mt-2 space-y-0.5 list-disc list-inside">
              <li><code className="font-mono">destino</code>: <code className="font-mono">COCINA</code>, <code className="font-mono">BARTENDER</code> o <code className="font-mono">COCTEL</code></li>
              <li><code className="font-mono">enMenu</code>: <code className="font-mono">true</code> o <code className="font-mono">false</code></li>
              <li>Las categorías se crean automáticamente si no existen</li>
            </ul>
          </div>
          <Button variant="outline" size="sm" onClick={descargarPlantilla} className="shrink-0">
            <Download className="h-4 w-4 mr-1.5" />
            Descargar plantilla
          </Button>
        </div>
      </div>

      {/* Dropzone */}
      {!archivo && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) procesarArchivo(f) }}
          />
          <div
            onClick={() => fileRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed h-44 cursor-pointer transition-colors",
              dragging
                ? "border-primary bg-primary/5 text-primary"
                : "border-muted-foreground/25 text-muted-foreground hover:border-primary hover:text-primary"
            )}
          >
            <Upload className="h-8 w-8" />
            <div className="text-center">
              <p className="text-sm font-medium">{dragging ? "Suelta el archivo aquí" : "Arrastra tu CSV o haz clic para seleccionar"}</p>
              <p className="text-xs mt-0.5 opacity-70">Solo archivos .csv</p>
            </div>
          </div>
        </>
      )}

      {/* Vista previa */}
      {archivo && !resultado && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <span className="font-medium">{archivo}</span>
              <span className="text-muted-foreground">— {filas.length} producto{filas.length !== 1 ? "s" : ""}</span>
            </div>
            <button onClick={limpiar} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    {["#", "Nombre", "Categoría", "Precio", "Stock", "Mín.", "Destino", "Menú"].map((h) => (
                      <th key={h} className="text-left px-3 py-2 font-semibold text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filas.map((f, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="px-3 py-1.5 text-muted-foreground">{i + 2}</td>
                      <td className="px-3 py-1.5 font-medium">{f.nombre}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{f.categoria}</td>
                      <td className="px-3 py-1.5">${Number(f.precio).toFixed(2)}</td>
                      <td className="px-3 py-1.5">{f.stock}</td>
                      <td className="px-3 py-1.5">{f.stockMinimo}</td>
                      <td className="px-3 py-1.5">
                        <span className={cn(
                          "rounded-full px-2 py-0.5 font-medium",
                          f.destino === "COCINA"    ? "bg-orange-50 text-orange-700" :
                          f.destino === "COCTEL"    ? "bg-purple-50 text-purple-700" :
                                                      "bg-blue-50 text-blue-700"
                        )}>
                          {f.destino}
                        </span>
                      </td>
                      <td className="px-3 py-1.5">
                        {f.enMenu
                          ? <span className="text-green-600 font-medium">Sí</span>
                          : <span className="text-muted-foreground">No</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-3">
            <Button onClick={handleImportar} disabled={loading}>
              {loading ? "Importando..." : `Importar ${filas.length} producto${filas.length !== 1 ? "s" : ""}`}
            </Button>
            <Button variant="outline" onClick={limpiar}>Cancelar</Button>
          </div>
        </div>
      )}

      {/* Resultado */}
      {resultado && (
        <div className="space-y-4">
          {/* Resumen */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-600 shrink-0" />
              <div>
                <p className="text-2xl font-bold text-green-700">{resultado.importados}</p>
                <p className="text-sm text-green-600">producto{resultado.importados !== 1 ? "s" : ""} importado{resultado.importados !== 1 ? "s" : ""}</p>
              </div>
            </div>
            <div className={cn(
              "rounded-lg border p-4 flex items-center gap-3",
              resultado.errores.length > 0 ? "border-red-200 bg-red-50" : "border-muted bg-muted/30"
            )}>
              <AlertCircle className={cn("h-8 w-8 shrink-0", resultado.errores.length > 0 ? "text-red-500" : "text-muted-foreground")} />
              <div>
                <p className={cn("text-2xl font-bold", resultado.errores.length > 0 ? "text-red-700" : "text-muted-foreground")}>{resultado.errores.length}</p>
                <p className={cn("text-sm", resultado.errores.length > 0 ? "text-red-600" : "text-muted-foreground")}>fila{resultado.errores.length !== 1 ? "s" : ""} con error</p>
              </div>
            </div>
          </div>

          {/* Detalle de errores */}
          {resultado.errores.length > 0 && (
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-red-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-red-700">
                Filas con error
              </div>
              <div className="divide-y">
                {resultado.errores.map((e, i) => (
                  <div key={i} className="flex items-start gap-3 px-4 py-2.5 text-sm">
                    <span className="text-muted-foreground font-mono w-12 shrink-0">Fila {e.fila}</span>
                    <span className="font-medium w-40 shrink-0 truncate">{e.nombre}</span>
                    <span className="text-red-600">{e.error}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button onClick={() => router.push("/inventario")}>Ver inventario</Button>
            <Button variant="outline" onClick={limpiar}>Importar otro archivo</Button>
          </div>
        </div>
      )}
    </div>
  )
}
