"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useOrdenStore, type Orden, type OrdenItem } from "@/store/useOrdenStore"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Minus, Plus, Trash2, ShoppingCart, UtensilsCrossed, MessageSquare,
  Pencil, Link2, Link2Off, CalendarClock, UserCheck, X, Check,
  Receipt, ShieldCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"

type Producto    = { id: string; nombre: string; precio: number }
type Categoria   = { id: string; nombre: string; productos: Producto[] }
type MesaInfo    = { id: string; numero: number; capacidad: number }
type Mesero      = { id: string; nombre: string }
type ReservaData = { id: string; cliente: string; fecha: string; personas: number; nota: string | null; estado: string }

type Mesa = {
  id: string; numero: number; capacidad: number; estado: string
  meseroId: string | null; mesero: Mesero | null
  mesaPrincipalId: string | null; mesaPrincipal: { id: string; numero: number } | null
  mesasSecundarias: MesaInfo[]
}

const estadoItemLabel: Record<string, { label: string; class: string }> = {
  PENDIENTE:      { label: "Pendiente",  class: "bg-yellow-100 text-yellow-700" },
  EN_PREPARACION: { label: "Preparando", class: "bg-blue-100 text-blue-700" },
  LISTO:          { label: "Listo",      class: "bg-green-100 text-green-700" },
  ENTREGADO:      { label: "Entregado",  class: "bg-gray-100 text-gray-500" },
}

function calcTotal(items: OrdenItem[]) {
  return items.reduce((sum, i) => sum + Number(i.precio) * i.cantidad, 0)
}

function formatFechaReserva(iso: string) {
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso))
}

export function MesaDetalle({
  mesa, ordenInicial, categorias, rol, meseros, mesasLibres, reservas,
}: {
  mesa: Mesa; ordenInicial: Orden | null; categorias: Categoria[]
  rol: string; meseros: Mesero[]; mesasLibres: MesaInfo[]; reservas: ReservaData[]
}) {
  const router = useRouter()
  const { orden, setOrden, addOrUpdateItem, removeItem, updateItem, setEstado } = useOrdenStore()

  const [loadingItem, setLoadingItem]   = useState<string | null>(null)
  const [abriendo, setAbriendo]         = useState(false)
  const [catActiva, setCatActiva]       = useState(categorias[0]?.id ?? "")
  const [seleccionado, setSeleccionado] = useState<{ producto: Producto; nota: string; cuenta: number } | null>(null)

  // Mesero
  const [meseroActual, setMeseroActual]         = useState(mesa.mesero)
  const [cambiandoMesero, setCambiandoMesero]   = useState(false)
  const [meseroSeleccionado, setMeseroSel]      = useState(mesa.meseroId ?? "")
  const [guardandoMesero, setGuardandoMesero]   = useState(false)

  // Capacidad inline
  const [editandoCap, setEditandoCap]   = useState(false)
  const [nuevaCap, setNuevaCap]         = useState(mesa.capacidad)
  const [guardandoCap, setGuardandoCap] = useState(false)

  // Juntar mesas
  const [juntando, setJuntando]         = useState(false)
  const [separando, setSeparando]       = useState<string | null>(null)
  const [secundarias, setSecundarias]   = useState(mesa.mesasSecundarias)

  // Reservas
  const [cancelandoReserva, setCancelando] = useState<string | null>(null)

  // Cuentas separadas
  const [cuentaActiva, setCuentaActiva] = useState(1)

  // Modal de cancelar orden (requiere admin)
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [adminEmail, setAdminEmail]           = useState("")
  const [adminPassword, setAdminPassword]     = useState("")
  const [verificando, setVerificando]         = useState(false)

  const capacidadTotal = mesa.capacidad + secundarias.reduce((s, m) => s + m.capacidad, 0)
  const esSecundaria   = !!mesa.mesaPrincipalId

  // Número de cuentas activo (máximo cuenta usado, mínimo 1)
  const numCuentas = useMemo(() => {
    if (!orden?.items.length) return 1
    return Math.max(...orden.items.map((i) => i.cuenta), 1)
  }, [orden?.items])

  // Items filtrados por cuenta activa (0 = todas)
  const itemsFiltrados = useMemo(() => {
    if (!orden) return []
    if (cuentaActiva === 0) return orden.items
    return orden.items.filter((i) => i.cuenta === cuentaActiva)
  }, [orden, cuentaActiva])

  const totalCuentaActiva = calcTotal(itemsFiltrados)

  useEffect(() => { setOrden(ordenInicial) }, [ordenInicial, setOrden])

  // ── Orden ──────────────────────────────────────────────────────────────────

  const abrirOrden = async () => {
    setAbriendo(true)
    const res = await fetch("/api/ordenes", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mesaId: mesa.id }),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error al abrir orden"); setAbriendo(false); return }
    setOrden({ ...json, items: [] })
    setAbriendo(false)
    toast.success("Orden abierta")
  }

  const agregarProducto = async (producto: Producto, nota?: string, cuenta = 1) => {
    if (!orden) return
    setLoadingItem(producto.id)
    const res = await fetch(`/api/ordenes/${orden.id}/items`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productoId: producto.id, cantidad: 1, nota: nota?.trim() || undefined, cuenta }),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error"); setLoadingItem(null); return }
    addOrUpdateItem(json)
    setLoadingItem(null)
    setSeleccionado(null)
  }

  const cambiarCantidad = async (item: OrdenItem, delta: number) => {
    if (!orden) return
    const nuevaCantidad = item.cantidad + delta
    setLoadingItem(item.id)
    if (nuevaCantidad <= 0) {
      const res = await fetch(`/api/ordenes/${orden.id}/items/${item.id}`, { method: "DELETE" })
      if (res.ok) { removeItem(item.id) } else { toast.error("Error al eliminar") }
    } else {
      const res = await fetch(`/api/ordenes/${orden.id}/items/${item.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: nuevaCantidad }),
      })
      const json = await res.json()
      if (res.ok) { updateItem(json) } else { toast.error("Error al actualizar") }
    }
    setLoadingItem(null)
  }

  const cambiarEstadoOrden = async (nuevoEstado: string) => {
    if (!orden) return
    const res = await fetch(`/api/ordenes/${orden.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    })
    if (!res.ok) { toast.error("Error al actualizar orden"); return }
    if (nuevoEstado === "CANCELADA") {
      toast.success("Orden cancelada"); setOrden(null); router.push("/mesas"); router.refresh()
    } else if (nuevoEstado === "LISTA") {
      setEstado("LISTA"); toast.success("Orden marcada como lista"); router.push("/mesas"); router.refresh()
    }
  }

  // Cancelar con verificación de admin
  const confirmarCancelacionAdmin = async () => {
    setVerificando(true)
    const res = await fetch("/api/auth/verificar-admin", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    })
    const json = await res.json()
    setVerificando(false)
    if (!res.ok) { toast.error(json.error ?? "Credenciales incorrectas"); return }
    setShowCancelModal(false)
    setAdminEmail(""); setAdminPassword("")
    await cambiarEstadoOrden("CANCELADA")
  }

  // ── Mesero ─────────────────────────────────────────────────────────────────

  const guardarMesero = async () => {
    setGuardandoMesero(true)
    const res = await fetch(`/api/mesas/${mesa.id}/mesero`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meseroId: meseroSeleccionado || null }),
    })
    const json = await res.json()
    setGuardandoMesero(false)
    if (!res.ok) { toast.error(json.error ?? "Error"); return }
    setMeseroActual(json.mesero)
    setCambiandoMesero(false)
    toast.success(json.mesero ? `Mesero asignado: ${json.mesero.nombre}` : "Mesero desasignado")
  }

  // ── Capacidad inline ───────────────────────────────────────────────────────

  const guardarCapacidad = async () => {
    if (nuevaCap === mesa.capacidad || nuevaCap < 1) { setEditandoCap(false); return }
    setGuardandoCap(true)
    const res = await fetch(`/api/mesas/${mesa.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ capacidad: nuevaCap }),
    })
    setGuardandoCap(false)
    if (!res.ok) { toast.error("Error al guardar"); return }
    setEditandoCap(false)
    toast.success("Capacidad actualizada")
    router.refresh()
  }

  // ── Juntar / separar ───────────────────────────────────────────────────────

  const juntarConMesa = async (mesaSecundariaId: string) => {
    const res = await fetch(`/api/mesas/${mesa.id}/juntar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mesaSecundariaId }),
    })
    const json = await res.json()
    if (!res.ok) { toast.error(json.error ?? "Error al unir mesas"); return }
    const sec = mesasLibres.find((m) => m.id === mesaSecundariaId)
    if (sec) setSecundarias((prev) => [...prev, sec])
    setJuntando(false)
    toast.success(`Mesa ${json.secundaria.numero} unida`)
  }

  const separarMesa = async (mesaSecundariaId: string) => {
    setSeparando(mesaSecundariaId)
    const res = await fetch(`/api/mesas/${mesa.id}/juntar`, {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mesaSecundariaId }),
    })
    setSeparando(null)
    if (!res.ok) { toast.error("Error al separar"); return }
    setSecundarias((prev) => prev.filter((m) => m.id !== mesaSecundariaId))
    toast.success("Mesas separadas")
  }

  // ── Reservas ───────────────────────────────────────────────────────────────

  const cancelarReserva = async (reservaId: string) => {
    setCancelando(reservaId)
    const res = await fetch(`/api/reservas/${reservaId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: "CANCELADA" }),
    })
    setCancelando(null)
    if (!res.ok) { toast.error("Error al cancelar"); return }
    toast.success("Reserva cancelada")
    router.refresh()
  }

  const mesasLibresDisponibles = mesasLibres.filter((m) => !secundarias.some((s) => s.id === m.id))

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Modal: autorización admin para cancelar */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-background rounded-xl border shadow-lg w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-destructive" />
              <h2 className="font-semibold text-base">Autorización requerida</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Para cancelar la orden se requieren las credenciales de un administrador.
            </p>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="admin-email">Email del administrador</Label>
                <Input
                  id="admin-email" type="email" autoFocus
                  value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@restaurante.com"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="admin-pass">Contraseña</Label>
                <Input
                  id="admin-pass" type="password"
                  value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") confirmarCancelacionAdmin() }}
                  placeholder="••••••••"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                variant="destructive" className="flex-1"
                onClick={confirmarCancelacionAdmin}
                disabled={verificando || !adminEmail || !adminPassword}
              >
                {verificando ? "Verificando..." : "Confirmar cancelación"}
              </Button>
              <Button variant="outline" onClick={() => {
                setShowCancelModal(false); setAdminEmail(""); setAdminPassword("")
              }}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 h-full">
        {/* Panel izquierdo */}
        <div className="flex-1 flex flex-col gap-4">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">Mesa {mesa.numero}</h1>
                {esSecundaria && (
                  <Badge variant="secondary" className="text-xs">
                    Unida a Mesa {mesa.mesaPrincipal?.numero}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {editandoCap ? (
                  <>
                    <input
                      type="number" min={1} autoFocus value={nuevaCap}
                      onChange={(e) => setNuevaCap(Number(e.target.value))}
                      onKeyDown={(e) => { if (e.key === "Enter") guardarCapacidad(); if (e.key === "Escape") setEditandoCap(false) }}
                      className="w-16 text-sm border rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button onClick={guardarCapacidad} disabled={guardandoCap} className="text-primary hover:text-primary/70">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setEditandoCap(false)} className="text-muted-foreground hover:text-foreground">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-sm text-muted-foreground">
                      {capacidadTotal} persona{capacidadTotal !== 1 ? "s" : ""}
                      {secundarias.length > 0 && ` (${mesa.capacidad}+${secundarias.map(s => s.capacidad).join("+")})`}
                    </span>
                    {rol === "ADMIN" && (
                      <button onClick={() => { setNuevaCap(mesa.capacidad); setEditandoCap(true) }}
                        className="text-muted-foreground hover:text-foreground">
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            <button onClick={() => router.push("/mesas")} className="text-sm text-muted-foreground hover:text-foreground">
              ← Volver
            </button>
          </div>

          {/* Mesero */}
          <div className="rounded-lg border px-3 py-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  {meseroActual
                    ? <><span className="text-muted-foreground">Mesero: </span><span className="font-medium">{meseroActual.nombre}</span></>
                    : <span className="text-muted-foreground">Sin mesero asignado</span>}
                </span>
              </div>
              {["ADMIN", "CAJERO"].includes(rol) && !cambiandoMesero && (
                <button onClick={() => setCambiandoMesero(true)}
                  className="text-xs text-primary hover:text-primary/70 font-medium">
                  {meseroActual ? "Cambiar" : "Asignar"}
                </button>
              )}
            </div>
            {cambiandoMesero && (
              <div className="flex items-center gap-2 pt-1">
                <select value={meseroSeleccionado} onChange={(e) => setMeseroSel(e.target.value)}
                  className="flex-1 text-sm border rounded px-2 py-1.5 bg-background focus:outline-none focus:ring-1 focus:ring-primary">
                  <option value="">— Sin mesero —</option>
                  {meseros.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                </select>
                <button onClick={guardarMesero} disabled={guardandoMesero}
                  className="text-xs rounded-md bg-primary px-3 py-1.5 text-primary-foreground hover:bg-primary/80 disabled:opacity-50">
                  Guardar
                </button>
                <button onClick={() => setCambiandoMesero(false)}
                  className="text-xs rounded-md border px-3 py-1.5 hover:bg-muted">
                  Cancelar
                </button>
              </div>
            )}
          </div>

          {/* Mesas unidas */}
          {!esSecundaria && (
            <div className="rounded-lg border px-3 py-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {secundarias.length > 0
                      ? `Unida con: ${secundarias.map((m) => `Mesa ${m.numero}`).join(", ")}`
                      : "Sin mesas unidas"}
                  </span>
                </div>
                {!juntando && mesasLibresDisponibles.length > 0 && (
                  <button onClick={() => setJuntando(true)}
                    className="text-xs text-primary hover:text-primary/70 font-medium">
                    Unir mesa
                  </button>
                )}
              </div>
              {secundarias.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {secundarias.map((sec) => (
                    <span key={sec.id} className="inline-flex items-center gap-1 text-xs bg-muted rounded-full px-2 py-1">
                      Mesa {sec.numero} ({sec.capacidad})
                      <button onClick={() => separarMesa(sec.id)} disabled={separando === sec.id}
                        className="text-muted-foreground hover:text-destructive ml-0.5 disabled:opacity-40">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {juntando && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs text-muted-foreground">Seleccionar mesa libre:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {mesasLibresDisponibles.map((m) => (
                      <button key={m.id} onClick={() => juntarConMesa(m.id)}
                        className="text-xs rounded-full border px-3 py-1 hover:bg-primary hover:text-primary-foreground transition-colors">
                        Mesa {m.numero} ({m.capacidad} pers.)
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setJuntando(false)}
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                    <Link2Off className="h-3 w-3" /> Cancelar
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Reservas activas */}
          {reservas.length > 0 && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-700">
                  {reservas.length === 1 ? "Reserva" : `${reservas.length} reservas`}
                </span>
              </div>
              {reservas.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium">{r.cliente} · {r.personas} pers.</p>
                    <p className="text-xs text-muted-foreground">{formatFechaReserva(r.fecha)}</p>
                    {r.nota && <p className="text-xs text-muted-foreground italic">{r.nota}</p>}
                  </div>
                  <button
                    onClick={() => { if (confirm(`¿Cancelar reserva de ${r.cliente}?`)) cancelarReserva(r.id) }}
                    disabled={cancelandoReserva === r.id}
                    className="text-xs text-destructive hover:text-destructive/70 shrink-0 disabled:opacity-40">
                    Cancelar
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Sección de orden */}
          {esSecundaria ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-12">
              <Link2 className="h-10 w-10 text-muted-foreground/40" />
              <p className="text-muted-foreground text-center text-sm">
                Esta mesa está unida a la <strong>Mesa {mesa.mesaPrincipal?.numero}</strong>.
              </p>
              <button onClick={() => router.push(`/mesas/${mesa.mesaPrincipal?.id}`)}
                className="text-sm text-primary hover:text-primary/70 font-medium">
                Ir a Mesa {mesa.mesaPrincipal?.numero} →
              </button>
            </div>
          ) : !orden ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-12">
              <UtensilsCrossed className="h-12 w-12 text-muted-foreground/40" />
              <p className="text-muted-foreground text-center">No hay orden activa en esta mesa</p>
              <div className="flex flex-wrap gap-2 justify-center">
                <button onClick={abrirOrden} disabled={abriendo}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 h-9 text-sm font-medium text-primary-foreground hover:bg-primary/80 disabled:opacity-50">
                  <ShoppingCart className="h-4 w-4" />
                  {abriendo ? "Abriendo..." : "Abrir nueva orden"}
                </button>
                <button onClick={() => router.push(`/mesas/reservas/nueva?mesaId=${mesa.id}`)}
                  className="inline-flex items-center gap-2 rounded-lg border px-4 h-9 text-sm font-medium hover:bg-muted">
                  <CalendarClock className="h-4 w-4" />
                  Reservar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Orden activa</span>
                  <Badge variant="secondary">{orden.estado.replace("_", " ")}</Badge>
                </div>
                <span className="text-xs text-muted-foreground">Atendida por: {orden.usuario.nombre}</span>
              </div>

              {/* Tabs de cuentas separadas */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <Receipt className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <button
                  onClick={() => setCuentaActiva(0)}
                  className={cn(
                    "text-xs rounded-full px-3 py-1 font-medium transition-colors",
                    cuentaActiva === 0
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}>
                  Todas
                </button>
                {Array.from({ length: numCuentas }, (_, i) => i + 1).map((n) => {
                  const itemsCuenta = orden.items.filter((i) => i.cuenta === n)
                  const subtotal = calcTotal(itemsCuenta)
                  return (
                    <button key={n}
                      onClick={() => setCuentaActiva(n)}
                      className={cn(
                        "text-xs rounded-full px-3 py-1 font-medium transition-colors",
                        cuentaActiva === n
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      )}>
                      Cuenta {n} {itemsCuenta.length > 0 && `· $${subtotal.toFixed(0)}`}
                    </button>
                  )
                })}
                <button
                  onClick={() => setCuentaActiva(numCuentas + 1)}
                  className="text-xs rounded-full px-2 py-1 border border-dashed text-muted-foreground hover:text-foreground transition-colors"
                  title="Agregar cuenta">
                  + Cuenta
                </button>
              </div>

              {/* Lista de items */}
              <div className="border rounded-lg overflow-hidden">
                {itemsFiltrados.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8 text-sm">
                    {cuentaActiva === 0
                      ? "Sin ítems aún — agrega productos desde el menú"
                      : `Cuenta ${cuentaActiva} vacía — selecciónala al agregar productos`}
                  </p>
                ) : (
                  <div className="divide-y">
                    {itemsFiltrados.map((item) => {
                      const cfg = estadoItemLabel[item.estado] ?? estadoItemLabel.PENDIENTE
                      return (
                        <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-medium truncate">{item.producto.nombre}</p>
                              {numCuentas > 1 && cuentaActiva === 0 && (
                                <span className="text-[10px] bg-muted text-muted-foreground rounded px-1 shrink-0">
                                  C{item.cuenta}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className={cn("text-xs rounded-full px-2 py-0.5", cfg.class)}>{cfg.label}</span>
                            </div>
                            {item.nota && (
                              <div className="flex items-start gap-1 mt-1">
                                <MessageSquare className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />
                                <span className="text-xs text-foreground/70 leading-snug">{item.nota}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button onClick={() => cambiarCantidad(item, -1)} disabled={loadingItem === item.id}
                              className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted disabled:opacity-40">
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-sm font-medium">{item.cantidad}</span>
                            <button onClick={() => cambiarCantidad(item, 1)} disabled={loadingItem === item.id}
                              className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted disabled:opacity-40">
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-medium w-20 text-right">
                            ${(Number(item.precio) * item.cantidad).toFixed(2)}
                          </span>
                          <button onClick={() => cambiarCantidad(item, -item.cantidad)} disabled={loadingItem === item.id}
                            className="text-destructive hover:text-destructive/70 disabled:opacity-40">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Total cuenta seleccionada */}
              {itemsFiltrados.length > 0 && (
                <>
                  <Separator />
                  <div className="flex justify-between text-base font-semibold px-1">
                    <span>{cuentaActiva > 0 ? `Total Cuenta ${cuentaActiva}` : "Total"}</span>
                    <span>${totalCuentaActiva.toFixed(2)}</span>
                  </div>
                  {cuentaActiva > 0 && numCuentas > 1 && (
                    <p className="text-xs text-muted-foreground px-1 -mt-2">
                      Total general: ${calcTotal(orden.items).toFixed(2)}
                    </p>
                  )}
                </>
              )}

              {/* Acciones */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button onClick={() => router.push(`/caja?ordenId=${orden.id}`)}
                  disabled={orden.items.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 h-9 text-sm font-medium text-primary-foreground hover:bg-primary/80 disabled:opacity-40">
                  Cobrar cuenta
                </button>
                <button onClick={() => cambiarEstadoOrden("LISTA")}
                  disabled={orden.estado === "LISTA" || orden.items.length === 0}
                  className="inline-flex items-center rounded-lg border px-4 h-9 text-sm font-medium hover:bg-muted disabled:opacity-40">
                  Marcar lista
                </button>
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 text-destructive px-4 h-9 text-sm font-medium hover:bg-destructive/10">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Cancelar orden
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Panel derecho: Menú */}
        {orden && !esSecundaria && (
          <div className="lg:w-80 flex flex-col gap-3">
            <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Menú</h2>

            <div className="flex flex-wrap gap-1.5">
              {categorias.map((cat) => (
                <button key={cat.id} onClick={() => setCatActiva(cat.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    catActiva === cat.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}>
                  {cat.nombre}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[60vh]">
              {categorias.find((c) => c.id === catActiva)?.productos.map((p) => (
                <div key={p.id}>
                  <button
                    onClick={() => setSeleccionado(
                      seleccionado?.producto.id === p.id
                        ? null
                        : { producto: p, nota: "", cuenta: cuentaActiva > 0 ? cuentaActiva : 1 }
                    )}
                    disabled={loadingItem === p.id}
                    className={cn(
                      "w-full flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors disabled:opacity-50",
                      seleccionado?.producto.id === p.id
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted"
                    )}>
                    <span className="text-sm font-medium">{p.nombre}</span>
                    <span className="text-sm text-muted-foreground ml-2 shrink-0">${Number(p.precio).toFixed(2)}</span>
                  </button>

                  {seleccionado?.producto.id === p.id && (
                    <div className="mt-1 mb-1 rounded-lg border border-primary/20 bg-muted/40 px-3 py-2.5 space-y-2">
                      {/* Selector de cuenta */}
                      {numCuentas >= 1 && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground shrink-0">Cuenta:</span>
                          <div className="flex gap-1 flex-wrap">
                            {Array.from({ length: Math.max(numCuentas, cuentaActiva > 0 ? cuentaActiva : 1) }, (_, i) => i + 1).map((n) => (
                              <button key={n}
                                type="button"
                                onClick={() => setSeleccionado({ ...seleccionado, cuenta: n })}
                                className={cn(
                                  "text-xs rounded px-2 py-0.5 transition-colors",
                                  seleccionado.cuenta === n
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-background border hover:bg-muted"
                                )}>
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="relative">
                        <MessageSquare className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                        <input
                          autoFocus type="text" placeholder="Comentario (opcional)"
                          value={seleccionado.nota}
                          onChange={(e) => setSeleccionado({ ...seleccionado, nota: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") agregarProducto(p, seleccionado.nota, seleccionado.cuenta)
                            if (e.key === "Escape") setSeleccionado(null)
                          }}
                          className="w-full rounded-md border bg-background pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => agregarProducto(p, seleccionado.nota, seleccionado.cuenta)}
                          disabled={loadingItem === p.id}
                          className="flex-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/80 disabled:opacity-50">
                          {loadingItem === p.id ? "Agregando..." : `Agregar a Cuenta ${seleccionado.cuenta}`}
                        </button>
                        <button onClick={() => setSeleccionado(null)}
                          className="rounded-md border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
