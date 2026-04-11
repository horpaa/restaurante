import { create } from "zustand"

export type Usuario = {
  id: string
  nombre: string
  email: string
  rol: "ADMIN" | "CAJERO" | "MESERO" | "COCINERO" | "BARTENDER" | "COCTEL"
  activo: boolean
  createdAt: string
}

type UsuarioStore = {
  usuarios: Usuario[]
  loading: boolean
  setUsuarios: (usuarios: Usuario[]) => void
  setLoading: (loading: boolean) => void
  addUsuario: (usuario: Usuario) => void
  updateUsuario: (usuario: Usuario) => void
  removeUsuario: (id: string) => void
}

export const useUsuarioStore = create<UsuarioStore>((set) => ({
  usuarios: [],
  loading: false,
  setUsuarios: (usuarios) => set({ usuarios }),
  setLoading: (loading) => set({ loading }),
  addUsuario: (usuario) => set((s) => ({ usuarios: [usuario, ...s.usuarios] })),
  updateUsuario: (usuario) =>
    set((s) => ({ usuarios: s.usuarios.map((u) => (u.id === usuario.id ? usuario : u)) })),
  removeUsuario: (id) => set((s) => ({ usuarios: s.usuarios.filter((u) => u.id !== id) })),
}))
