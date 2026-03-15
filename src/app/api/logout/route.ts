import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function POST() {
  const cookieStore = await cookies()

  // NextAuth v5 session cookies
  cookieStore.delete("authjs.session-token")
  cookieStore.delete("authjs.csrf-token")
  cookieStore.delete("authjs.callback-url")

  // Secure variants (production / HTTPS)
  cookieStore.delete("__Secure-authjs.session-token")
  cookieStore.delete("__Secure-authjs.csrf-token")
  cookieStore.delete("__Secure-authjs.callback-url")

  return NextResponse.json({ ok: true })
}
