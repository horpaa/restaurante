"use client"

import { useEffect, useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Delete, ArrowLeft } from "lucide-react"

type Usuario = { id: string; nombre: string; email: string; rol: string }

const rolLabel: Record<string, string> = {
  ADMIN: "Administrador",
  CAJERO: "Cajero",
  MESERO: "Mesero",
  COCINERO: "Cocinero",
}

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"]

function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export default function LoginPage() {
  const router = useRouter()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [seleccionado, setSeleccionado] = useState<Usuario | null>(null)
  const [pin, setPin] = useState("")
  const [error, setError] = useState("")
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    fetch("/api/usuarios/publico")
      .then((r) => r.json())
      .then(setUsuarios)
  }, [])

  const presionarTecla = (tecla: string) => {
    if (tecla === "⌫") {
      setPin((p) => p.slice(0, -1))
      setError("")
      return
    }
    if (pin.length >= 8) return
    setPin((p) => p + tecla)
    setError("")
  }

  const ingresar = async () => {
    if (!seleccionado || pin.length < 4) {
      setError("Ingresa al menos 4 dígitos")
      return
    }
    setCargando(true)
    setError("")
    const res = await signIn("credentials", {
      email: seleccionado.email,
      password: pin,
      redirect: false,
    })
    setCargando(false)
    if (res?.error) {
      setError("PIN incorrecto")
      setPin("")
    } else {
      router.push("/mesas")
    }
  }

  // ── Pantalla 1: selección de usuario ────────────────────────────────────────
  if (!seleccionado) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/40 gap-8 p-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Sistema Restaurante</h1>
          <p className="text-muted-foreground mt-1">Selecciona tu usuario</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 w-full max-w-lg">
          {usuarios.map((u) => (
            <button
              key={u.id}
              onClick={() => { setSeleccionado(u); setPin(""); setError("") }}
              className="flex flex-col items-center gap-3 rounded-2xl border bg-background p-6 shadow-sm hover:shadow-md hover:border-primary/50 hover:bg-primary/5 transition-all"
            >
              <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-bold">
                {iniciales(u.nombre)}
              </div>
              <div className="text-center">
                <p className="font-semibold leading-tight">{u.nombre}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{rolLabel[u.rol] ?? u.rol}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ── Pantalla 2: teclado numérico ─────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/40 gap-6 p-6">
      {/* Usuario seleccionado */}
      <div className="flex flex-col items-center gap-3">
        <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
          {iniciales(seleccionado.nombre)}
        </div>
        <div className="text-center">
          <p className="text-xl font-semibold">{seleccionado.nombre}</p>
          <p className="text-sm text-muted-foreground">{rolLabel[seleccionado.rol] ?? seleccionado.rol}</p>
        </div>
      </div>

      {/* Indicador de PIN */}
      <div className="flex gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-3 w-3 rounded-full border-2 transition-all",
              i < pin.length
                ? "bg-primary border-primary scale-110"
                : "border-muted-foreground/40"
            )}
          />
        ))}
      </div>

      {error && (
        <p className="text-sm text-destructive font-medium">{error}</p>
      )}

      {/* Teclado numérico */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
        {TECLAS.map((tecla, i) => {
          if (tecla === "") return <div key={i} />

          if (tecla === "⌫") {
            return (
              <button
                key={i}
                onClick={() => presionarTecla(tecla)}
                className="flex items-center justify-center h-16 rounded-2xl border bg-background shadow-sm hover:bg-muted active:scale-95 transition-all text-muted-foreground"
              >
                <Delete className="h-5 w-5" />
              </button>
            )
          }

          return (
            <button
              key={i}
              onClick={() => presionarTecla(tecla)}
              className="flex items-center justify-center h-16 rounded-2xl border bg-background shadow-sm hover:bg-muted active:scale-95 transition-all text-xl font-semibold"
            >
              {tecla}
            </button>
          )
        })}
      </div>

      {/* Botón ingresar */}
      <button
        onClick={ingresar}
        disabled={pin.length < 4 || cargando}
        className="w-full max-w-xs h-14 rounded-2xl bg-primary text-primary-foreground font-semibold text-base hover:bg-primary/90 disabled:opacity-40 active:scale-95 transition-all shadow"
      >
        {cargando ? "Ingresando..." : "Ingresar"}
      </button>

      {/* Volver */}
      <button
        onClick={() => { setSeleccionado(null); setPin(""); setError("") }}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Cambiar usuario
      </button>
    </div>
  )
}
