import type { Metadata } from "next"
import type React from "react"
import "@/app/globals.css"
import { Atkinson_Hyperlegible } from "next/font/google"

import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/context/auth-context"
import { FloatingChat } from "@/components/floating-chat"
import { Navbar } from "@/components/navbar"

// Drawn by the Braille Institute for people with low vision
const font = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"] })

export const metadata: Metadata = {
  title: { default: "HealthPredict: understand your test results", template: "%s | HealthPredict" },
  description: "See which of your test results are unusual, what they point to, and what to ask your doctor.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${font.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange={false}
          storageKey="healthpredict-theme"
        >
          <AuthProvider>
            <div className="flex min-h-dvh flex-col">
              <Navbar />
              {children}
              <footer className="border-t py-6">
                <p className="container text-muted-foreground">HealthPredict is a student project. It can be wrong, and it never replaces a doctor. In an emergency, call 112.</p>
              </footer>
            </div>
            <FloatingChat />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
