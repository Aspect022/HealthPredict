"use client"

import Link from "next/link"

import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/context/auth-context"

export function Navbar() {
  const { user, logout } = useAuth()
  const link = "inline-flex min-h-11 items-center font-bold hover:text-primary"
  return (
    <header className="border-b bg-card">
      <nav className="container flex items-center justify-between gap-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold">
          <span className="relative block h-2.5 w-9 rounded-full bg-usual" aria-hidden>
            <span className="absolute left-[62%] top-1/2 h-5 w-2 -translate-y-1/2 rounded-full bg-primary" />
          </span>
          HealthPredict
        </Link>
        <div className="flex items-center gap-4 sm:gap-6">
          <Link href="/profile" className={link}>
            My results
          </Link>
          {user ? (
            <button type="button" onClick={logout} className={link}>
              Log out
            </button>
          ) : (
            <Link href="/login" className={`${link} hidden sm:inline-flex`}>
              Log in
            </Link>
          )}
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
