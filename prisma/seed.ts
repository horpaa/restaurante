import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import bcrypt from "bcryptjs"
import "dotenv/config"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  // Usuarios
  await prisma.usuario.upsert({
    where: { email: "admin@restaurante.com" },
    update: { password: await bcrypt.hash("1234", 12) },
    create: { nombre: "Administrador", email: "admin@restaurante.com", password: await bcrypt.hash("1234", 12), rol: "ADMIN" },
  })
  await prisma.usuario.upsert({
    where: { email: "mesero@restaurante.com" },
    update: { password: await bcrypt.hash("1111", 12) },
    create: { nombre: "Mesero Demo", email: "mesero@restaurante.com", password: await bcrypt.hash("1111", 12), rol: "MESERO" },
  })
  await prisma.usuario.upsert({
    where: { email: "cocinero@restaurante.com" },
    update: { password: await bcrypt.hash("2222", 12) },
    create: { nombre: "Cocinero Demo", email: "cocinero@restaurante.com", password: await bcrypt.hash("2222", 12), rol: "COCINERO" },
  })

  console.log("Usuarios creados")

  // Mesas
  for (let i = 1; i <= 10; i++) {
    await prisma.mesa.upsert({
      where: { numero: i },
      update: {},
      create: { numero: i, capacidad: i <= 4 ? 2 : i <= 8 ? 4 : 6 },
    })
  }
  console.log("Mesas creadas (1-10)")

  // Categorías y Productos
  const cats = [
    {
      nombre: "Entradas",
      productos: [
        { nombre: "Ensalada César", precio: 85 },
        { nombre: "Sopa del día", precio: 70 },
        { nombre: "Guacamole con totopos", precio: 95 },
      ],
    },
    {
      nombre: "Platos fuertes",
      productos: [
        { nombre: "Arrachera a la parrilla", precio: 220 },
        { nombre: "Pollo a la plancha", precio: 180 },
        { nombre: "Pasta Bolognesa", precio: 160 },
        { nombre: "Filete de res", precio: 280 },
      ],
    },
    {
      nombre: "Bebidas",
      productos: [
        { nombre: "Agua natural", precio: 30 },
        { nombre: "Refresco", precio: 40 },
        { nombre: "Jugo natural", precio: 55 },
        { nombre: "Cerveza", precio: 65 },
        { nombre: "Vino copa", precio: 90 },
      ],
    },
    {
      nombre: "Postres",
      productos: [
        { nombre: "Pastel de chocolate", precio: 80 },
        { nombre: "Flan napolitano", precio: 65 },
        { nombre: "Helado 3 bolas", precio: 70 },
      ],
    },
  ]

  for (const cat of cats) {
    const categoria = await prisma.categoria.upsert({
      where: { nombre: cat.nombre },
      update: {},
      create: { nombre: cat.nombre },
    })
    for (const p of cat.productos) {
      const existe = await prisma.producto.findFirst({
        where: { nombre: p.nombre, categoriaId: categoria.id },
      })
      if (!existe) {
        await prisma.producto.create({
          data: { nombre: p.nombre, precio: p.precio, stock: 100, stockMinimo: 10, categoriaId: categoria.id },
        })
      }
    }
  }

  console.log("Categorías y productos creados")
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
