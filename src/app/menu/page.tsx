import { prisma } from "@/lib/prisma"
import { MenuClient } from "./_components/menu-client"

export const dynamic = "force-dynamic"

export default async function MenuPage() {
  const productos = await prisma.producto.findMany({
    where: { activo: true, enMenu: true },
    include: { categoria: { select: { id: true, nombre: true } } },
    orderBy: [{ categoria: { nombre: "asc" } }, { nombre: "asc" }],
  })

  const data = productos.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: p.precio.toString(),
    imagen: p.imagen,
    categoria: p.categoria,
  }))

  // Productos con imagen para la galería
  const conImagen = data.filter((p) => p.imagen).slice(0, 6)

  return (
    <>
      {/* Hero */}
      <section className="relative min-h-screen flex items-end pb-24 md:pb-32 overflow-hidden">
        {/* Imagen de fondo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero.png"
          alt="Hero"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Overlay oscuro para legibilidad del texto */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f0f] via-[#0f0f0f]/50 to-black/30" />

        {/* Contenido */}
        <div className="relative w-full px-6 md:px-16 flex flex-col items-center text-center">
          <p className="text-[#c8860a] uppercase tracking-[0.3em] text-sm font-medium mb-6">
            Bienvenido
          </p>
          <h1 className="text-5xl sm:text-6xl md:text-8xl font-black uppercase leading-none tracking-tight mb-8">
            <span className="text-[#c8860a]">Punta Arena</span><br />
            Mariscos
          </h1>
          <p className="text-white/60 text-lg max-w-md mb-10">
            Los mejores mariscos, frescos y preparados con pasión. ¡Por qué tú lo pediste!
          </p>
          <a
            href="#menu"
            className="inline-flex items-center gap-3 bg-[#c8860a] hover:bg-[#d4920f] text-black font-bold uppercase tracking-widest text-sm px-8 py-4 transition-colors"
          >
            Ordenar ahora
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/30 text-xs uppercase tracking-widest animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
        </div>
      </section>

      {/* Sección "nosotros" */}
      <section id="nosotros" className="px-6 md:px-16 py-24 max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-center">
        <div>
          <p className="text-[#c8860a] uppercase tracking-[0.3em] text-xs font-medium mb-4">Nuestra cocina</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase leading-tight mb-6">
            Platillos de temporada elaborados con pasión y los ingredientes más frescos.
          </h2>
          <p className="text-white/50 leading-relaxed">
            Cada platillo es una experiencia única, preparado con ingredientes de temporada
            seleccionados cuidadosamente. Nuestra cocina combina tradición y creatividad
            para ofrecerte sabores que perduran en la memoria.
          </p>
        </div>

        {/* Galería */}
        <div className="overflow-hidden rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nosotros.png" alt="Punta Arena" className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
        </div>
      </section>

      {/* Separador */}
      <div className="border-t border-white/10 mx-6 md:mx-16" />

      {/* Menú */}
      <section id="menu" className="px-6 md:px-16 py-16 max-w-6xl mx-auto">
        <div className="mb-10">
          <p className="text-[#c8860a] uppercase tracking-[0.3em] text-xs font-medium mb-2">Ordena en línea</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase">Nuestro menú</h2>
        </div>
        <MenuClient productos={data} />
      </section>
    </>
  )
}
