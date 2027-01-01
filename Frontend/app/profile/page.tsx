"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { openAgain } from "@/components/assessment"
import { Button } from "@/components/ui/button"
import { type Saved, clearHistory, readHistory } from "@/lib/api"
import { findCheck } from "@/lib/checks"
import { cn } from "@/lib/utils"

export default function ResultsPage() {
  const router = useRouter()
  const [results, setResults] = useState<Saved[] | null>(null)
  useEffect(() => setResults(readHistory()), [])
  if (!results) return <main className="flex-1" />
  return (
    <main className="container max-w-3xl flex-1 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight">My results</h1>
      <p className="mt-2 text-lg text-muted-foreground">{results.length ? "Saved only in this browser. Open one to change a value and see what happens." : "Nothing here yet. Your results will be saved in this browser after your first check."}</p>
      <ul className="mt-8 border-t">
        {results.map((r) => (
          <li key={r.id} className="border-b">
            <button
              type="button"
              onClick={() => {
                openAgain(r.check, r.values)
                router.push(`/${r.check}`)
              }}
              className="flex w-full items-center justify-between gap-4 py-4 text-left hover:text-primary"
            >
              <span>
                <span className="block text-lg font-bold">{findCheck(r.check)?.name}</span>
                <span className="text-muted-foreground">{new Date(r.id).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </span>
              <span className={cn("text-right font-bold", r.risk >= 0.5 ? "text-outside" : "text-inside")}>{r.risk >= 0.5 ? "Higher risk" : "Lower risk"}</span>
            </button>
          </li>
        ))}
      </ul>
      {results.length > 0 && (
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            clearHistory()
            setResults([])
          }}
        >
          Delete all results
        </Button>
      )}
    </main>
  )
}
