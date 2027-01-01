"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { RangeBar, RangeNote } from "@/components/range-bar"
import { ReportUpload } from "@/components/report-upload"
import { readReport } from "@/lib/api"
import { type Field, checks, fieldsOf, show, side } from "@/lib/checks"

const known = new Map<string, Field>()
for (const f of checks.flatMap(fieldsOf)) if (f.lab && !known.has(f.lab)) known.set(f.lab, f)

export default function ReportPage() {
  const [values, setValues] = useState<Record<string, number> | null>(null)
  const [summary, setSummary] = useState("")
  useEffect(() => {
    setValues(readReport())
    setSummary(sessionStorage.getItem("healthpredict-summary") ?? "")
  }, [])
  if (!values) return <main className="flex-1" />

  const found = Object.entries(values).flatMap(([lab, value]) => (known.has(lab) ? [{ field: known.get(lab)!, value }] : []))
  const tests = found.filter(({ field }) => field.low !== undefined).sort((a, b) => Math.abs(side(b.field, b.value)) - Math.abs(side(a.field, a.value)))
  const outside = tests.filter(({ field, value }) => side(field, value)).length
  const fits = checks
    .map((c) => {
      const fields = fieldsOf(c).filter((f) => f.low !== undefined)
      return { check: c, have: fields.filter((f) => f.lab && values[f.lab] !== undefined).length, of: fields.length }
    })
    .filter((x) => x.have > 0)
    .sort((a, b) => b.have / b.of - a.have / a.of)

  if (!found.length)
    return (
      <main className="container max-w-xl flex-1 py-12">
        <h1 className="mb-6 text-3xl font-bold">No values to show yet</h1>
        <p className="mb-6 text-lg">Upload a report with its text in it. Photos and scans can’t be read, but you can type the numbers into any check.</p>
        {summary && <p className="mb-6 whitespace-pre-line">{summary}</p>}
        <ReportUpload />
      </main>
    )
  return (
    <main className="container flex-1 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{outside ? `${outside} of ${tests.length} values are unusual` : `All ${tests.length} values look usual`}</h1>
      <p className="mt-2 text-lg text-muted-foreground">Found in your report. Labs use slightly different ranges, so the ones printed on your paper come first.</p>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div>
          <ul className="border-t">
            {tests.map(({ field, value }) => (
              <li key={field.key} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b py-3.5 sm:grid-cols-[13rem_8rem_1fr_11rem]">
                <span className="font-bold">{field.label}</span>
                <span className="text-right tabular-nums sm:text-left">{show(field, value)}</span>
                <RangeBar field={field} value={value} className="col-span-2 sm:col-span-1" />
                <RangeNote field={field} value={value} />
              </li>
            ))}
          </ul>
          {summary && (
            <section className="mt-10 max-w-[65ch]">
              <h2 className="mb-3 text-2xl font-bold">In plain words</h2>
              <p className="whitespace-pre-line text-lg leading-relaxed">{summary}</p>
            </section>
          )}
        </div>
        <aside className="rounded-xl border bg-card p-6">
          <h2 className="text-xl font-bold">Checks you can do with this</h2>
          <ul className="mt-2">
            {fits.map(({ check, have, of }) => (
              <li key={check.id} className="border-b last:border-0">
                <Link href={`/${check.id}`} className="group flex items-center justify-between gap-3 py-3.5">
                  <span>
                    <span className="block text-lg font-bold group-hover:text-primary">{check.name}</span>
                    <span className="text-muted-foreground">
                      {have} of {of} test values filled in
                    </span>
                  </span>
                  <ArrowRight className="h-5 w-5 text-primary transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  )
}
