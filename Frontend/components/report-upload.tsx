"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FileText, Loader2 } from "lucide-react"

import { api, saveReport } from "@/lib/api"
import { cn } from "@/lib/utils"

export type Report = { values: Record<string, number>; analysis: string | null }

export function ReportUpload() {
  const router = useRouter()
  const [busy, setBusy] = useState("")
  const [over, setOver] = useState(false)
  const [error, setError] = useState("")

  async function read(file?: File) {
    if (!file) return
    setBusy(file.name)
    setError("")
    try {
      const body = new FormData()
      body.append("file", file)
      const report = await api<Report>("/analyze-pdf", body)
      saveReport(report.values)
      sessionStorage.setItem("healthpredict-summary", report.analysis ?? "")
      router.push("/report")
    } catch (e) {
      setError(e instanceof Error ? e.message : "This file could not be read")
      setBusy("")
    }
  }

  async function sample() {
    const reply = await fetch("/sample-report.pdf")
    read(new File([await reply.blob()], "sample-report.pdf", { type: "application/pdf" }))
  }

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          read(e.dataTransfer.files[0])
        }}
        className={cn("flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-card px-6 py-14 text-center transition-colors hover:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring", over && "border-primary bg-usual/30")}
      >
        {busy ? <Loader2 className="h-10 w-10 animate-spin text-primary" /> : <FileText className="h-10 w-10 text-primary" />}
        <span className="text-xl font-bold">{busy ? `Reading ${busy}` : "Upload a lab report"}</span>
        <span className="text-muted-foreground">PDF, up to 10 MB. It is read once and not saved on the server.</span>
        <input type="file" accept="application/pdf" className="sr-only" disabled={!!busy} onChange={(e) => read(e.target.files?.[0])} />
      </label>
      <button type="button" onClick={sample} disabled={!!busy} className="mt-3 min-h-11 w-full font-bold text-primary underline-offset-4 hover:underline">
        Try a sample report
      </button>
      {error && (
        <p role="alert" className="mt-2 font-bold text-outside">
          {error}
        </p>
      )}
    </div>
  )
}
