import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Menú | Punta Arena",
}

export default function MenuLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50">
        <div className="flex items-center justify-between px-6 md:px-12 h-16">
          <a href="/menu" className="font-bold text-lg tracking-widest uppercase text-white">
            Punta Arena
          </a>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium tracking-wider text-white/70">
            <a href="#menu" className="hover:text-white transition-colors uppercase">Menú</a>
            <a href="#nosotros" className="hover:text-white transition-colors uppercase">Nosotros</a>
          </nav>
          <a
            href="/login"
            className="flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors"
            title="Iniciar sesión"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="4"/>
              <path d="M20 21a8 8 0 1 0-16 0"/>
            </svg>
            <span className="hidden sm:inline uppercase tracking-wider text-xs">Staff</span>
          </a>
        </div>
      </header>

      {children}
    </div>
  )
}
