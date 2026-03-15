# Plan: Sistema de Gestión para Restaurante

## Stack
- **Frontend/Backend:** Next.js 16 (App Router)
- **Base de datos:** PostgreSQL + Prisma ORM
- **UI:** shadcn/ui + Tailwind CSS
- **Estado global:** Zustand
- **Formularios:** react-hook-form + Zod
- **Auth:** NextAuth.js (JWT + roles)

## Convenciones
- Crear/editar datos → **páginas dedicadas** (no modales)
- API → **Route Handlers** (`app/api/*/route.ts`), no Server Actions
- Estado global → **Zustand**
- Formularios → **react-hook-form** + **Zod**

---

## Módulos

### 1. Mesas y Órdenes
- Grid de mesas con estado visual (libre / ocupada / reservada)
- Crear/editar orden por mesa
- Agregar ítems del menú a la orden
- Dividir cuenta / combinar mesas

### 2. Cocina (Comandas)
- Vista en tiempo real de órdenes entrantes
- Estados: `pendiente → en preparación → listo → entregado`
- Filtro por estación (cocina caliente, fría, barra)
- Polling para actualizaciones en tiempo real

### 3. Inventario
- CRUD de productos/insumos
- Stock actual con alertas de stock mínimo
- Descuento automático de inventario al confirmar orden
- Historial de movimientos

### 4. Caja y Pagos
- Resumen de cuenta por mesa
- Métodos de pago: efectivo, tarjeta, mixto
- Aplicar descuentos / propinas
- Emitir comprobante (PDF)
- Cierre de caja diario

### 5. Reportes y Estadísticas
- Ventas por día / semana / mes
- Platillos más vendidos
- Ingresos por método de pago
- Exportar a CSV/PDF

### 6. Usuarios y Roles
- Roles: `admin | cajero | mesero | cocinero`
- Permisos por módulo
- CRUD de usuarios (solo admin)
- Sesión con NextAuth.js

---

## Estructura de Carpetas

```
src/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── mesas/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── ordenes/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── cocina/
│   │   │   └── page.tsx
│   │   ├── inventario/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── caja/
│   │   │   └── page.tsx
│   │   ├── reportes/
│   │   │   └── page.tsx
│   │   └── usuarios/
│   │       ├── page.tsx
│   │       └── [id]/page.tsx
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── mesas/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── ordenes/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── productos/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── inventario/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       ├── pagos/
│       │   └── route.ts
│       ├── reportes/
│       │   └── route.ts
│       └── usuarios/
│           ├── route.ts
│           └── [id]/route.ts
├── components/
│   ├── ui/                   # shadcn components
│   ├── mesas/
│   ├── cocina/
│   ├── inventario/
│   └── shared/
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   └── validations/          # schemas zod por módulo
├── store/                    # zustand stores
│   ├── useOrdenStore.ts
│   ├── useMesaStore.ts
│   └── useUIStore.ts
└── prisma/
    └── schema.prisma
```

---

## Modelo de Datos (Prisma)

```prisma
enum Rol       { ADMIN CAJERO MESERO COCINERO }
enum EstadoMesa  { LIBRE OCUPADA RESERVADA }
enum EstadoOrden { ABIERTA EN_PROCESO LISTA CERRADA CANCELADA }
enum EstadoItem  { PENDIENTE EN_PREPARACION LISTO ENTREGADO }
enum MetodoPago  { EFECTIVO TARJETA MIXTO }
enum TipoMovimiento { ENTRADA SALIDA AJUSTE }

model Usuario {
  id        String   @id @default(cuid())
  nombre    String
  email     String   @unique
  password  String
  rol       Rol      @default(MESERO)
  activo    Boolean  @default(true)
  createdAt DateTime @default(now())
  ordenes   Orden[]
}

model Mesa {
  id        String     @id @default(cuid())
  numero    Int        @unique
  capacidad Int
  estado    EstadoMesa @default(LIBRE)
  ordenes   Orden[]
}

model Categoria {
  id        String     @id @default(cuid())
  nombre    String     @unique
  productos Producto[]
}

model Producto {
  id          String      @id @default(cuid())
  nombre      String
  categoriaId String
  categoria   Categoria   @relation(fields: [categoriaId], references: [id])
  precio      Decimal     @db.Decimal(10, 2)
  stock       Int         @default(0)
  stockMinimo Int         @default(5)
  activo      Boolean     @default(true)
  items       OrdenItem[]
  movimientos Movimiento[]
}

model Orden {
  id        String      @id @default(cuid())
  mesaId    String
  mesa      Mesa        @relation(fields: [mesaId], references: [id])
  usuarioId String
  usuario   Usuario     @relation(fields: [usuarioId], references: [id])
  estado    EstadoOrden @default(ABIERTA)
  items     OrdenItem[]
  pago      Pago?
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt
}

model OrdenItem {
  id         String      @id @default(cuid())
  ordenId    String
  orden      Orden       @relation(fields: [ordenId], references: [id])
  productoId String
  producto   Producto    @relation(fields: [productoId], references: [id])
  cantidad   Int
  precio     Decimal     @db.Decimal(10, 2)
  nota       String?
  estado     EstadoItem  @default(PENDIENTE)
}

model Pago {
  id        String      @id @default(cuid())
  ordenId   String      @unique
  orden     Orden       @relation(fields: [ordenId], references: [id])
  metodo    MetodoPago
  subtotal  Decimal     @db.Decimal(10, 2)
  descuento Decimal     @default(0) @db.Decimal(10, 2)
  propina   Decimal     @default(0) @db.Decimal(10, 2)
  total     Decimal     @db.Decimal(10, 2)
  cambio    Decimal     @default(0) @db.Decimal(10, 2)
  fecha     DateTime    @default(now())
}

model Movimiento {
  id         String         @id @default(cuid())
  productoId String
  producto   Producto       @relation(fields: [productoId], references: [id])
  tipo       TipoMovimiento
  cantidad   Int
  nota       String?
  fecha      DateTime       @default(now())
}
```

---

## Fases de Desarrollo

| Fase | Módulo | Descripción |
|------|--------|-------------|
| 1 | Setup + Auth | Proyecto, DB, NextAuth, layout dashboard |
| 2 | Usuarios y Roles | CRUD usuarios, protección por rol |
| 3 | Mesas y Órdenes | Grid mesas, crear/editar órdenes, agregar ítems |
| 4 | Cocina (Comandas) | Vista cocina, cambio de estado de ítems |
| 5 | Inventario | CRUD productos, stock, movimientos |
| 6 | Caja y Pagos | Cobro, métodos de pago, cierre de caja |
| 7 | Reportes | Estadísticas, gráficas, exportar |
