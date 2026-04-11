import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

const PUBLIC_PATHS = ["/", "/menu", "/login"]

export default auth((req) => {
  const { pathname } = req.nextUrl
  const isLoggedIn = !!req.auth
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))

  if (!isLoggedIn && !isPublic) {
    return NextResponse.redirect(new URL("/login", req.url))
  }

  if (isLoggedIn && pathname.startsWith("/login")) {
    const rol = (req.auth?.user as { rol?: string })?.rol
    const home = (rol === "COCINERO" || rol === "BARTENDER" || rol === "COCTEL") ? "/cocina" : "/mesas"
    return NextResponse.redirect(new URL(home, req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|uploads|.*\\.png|.*\\.jpg|.*\\.webp).*)"],
}
