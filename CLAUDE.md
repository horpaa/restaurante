# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server (localhost:3000)
npm run build        # Production build
npm run lint         # ESLint
npm run db:migrate   # Run Prisma migrations (prisma migrate dev)
npm run db:seed      # Seed the database (tsx prisma/seed.ts)
npm run db:studio    # Open Prisma Studio
```

## Architecture

Next.js 16 App Router restaurant management system.

**Key conventions (follow strictly):**
- Data mutations → **dedicated pages**, never modals
- All backend logic → **Route Handlers** (`app/api/*/route.ts`), never Server Actions
- Global state → **Zustand** stores (`src/store/`)
- Forms → **react-hook-form** + **Zod** schemas (`src/lib/validations/`)
- Auth checks in every API route via `auth()` from `@/lib/auth`
- Role-based access: `ADMIN | CAJERO | MESERO | COCINERO`

**Auth flow:**
- `src/proxy.ts` is the Next.js middleware (not `middleware.ts`) — handles redirect to `/login`
- `src/lib/auth.ts` — NextAuth v5 with JWT strategy, credentials provider
- Session exposes `user.id` and `user.rol` (extended in `src/types/next-auth.d.ts`)

**Database:**
- Prisma 7 with `@prisma/adapter-pg` (driver adapter pattern)
- Connection URL goes in `prisma.config.ts` (NOT in `schema.prisma` — Prisma 7 removed `url` from datasource)
- `src/lib/prisma.ts` — singleton client using `PrismaPg` adapter with `DATABASE_URL`
- Shadow database requires `CREATEDB` on `rest_user`: `ALTER USER rest_user CREATEDB;`

**Route structure:**
- `(dashboard)/` — protected layout with sidebar, requires session
- `(dashboard)/mesas/` — table grid, order creation
- `(dashboard)/cocina/` — kitchen view with polling
- `(dashboard)/inventario/` — product CRUD + stock movements
- `(dashboard)/caja/` — payment processing + daily close
- `(dashboard)/reportes/` — sales statistics with Recharts
- `(dashboard)/usuarios/` — user CRUD (ADMIN only)

**API pattern** (all routes follow this):
```ts
const session = await auth()
if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
// role check if needed: if (session.user.rol !== "ADMIN") ...
const parsed = schema.safeParse(body)
if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
```

## Environment

```
DATABASE_URL="postgresql://rest_user:rest_passwd@localhost:5432/restaurante"
AUTH_SECRET="..."
AUTH_URL="http://localhost:3000"
```
