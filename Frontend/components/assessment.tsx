"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, Phone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { RangeBar, RangeNote } from "@/components/range-bar"
import { type Answer, ApiError, api, predict, readReport, saveResult } from "@/lib/api"
import { type Check, type Field, type Values, fieldsOf, show, side } from "@/lib/checks"
import { cn } from "@/lib/utils"

const DRAFTS = "healthpredict-open"

function Input({ field, value, set, wrong }: { field: Field; value?: number; set: (v?: number) => void; wrong: boolean }) {
  const id = `f-${field.key}`
  if (field.options && field.options.length <= 3)
    return (
      <fieldset className={cn("min-w-0", wrong && "rounded-lg outline outline-2 outline-offset-4 outline-outside")}>
        <legend className="mb-2 font-bold">{field.label}</legend>
        <div className="flex rounded-lg border bg-card p-1">
          {field.options.map(([v, label]) => (
            <label key={v} className="flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-md px-2 text-center leading-tight has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2">
              <input type="radio" id={`${id}-${v}`} name={id} className="sr-only" checked={value === v} onChange={() => set(v)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    )
  const box = cn("h-12 w-full rounded-lg border bg-card px-3 text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring", wrong && "border-outside ring-1 ring-outside")
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block font-bold">
        {field.label}
      </label>
      {field.options ? (
        <select id={id} value={value ?? ""} onChange={(e) => set(e.target.value === "" ? undefined : Number(e.target.value))} className={box}>
          <option value="" disabled>
            Choose
          </option>
          {field.options.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      ) : (
        <div className="relative">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={field.min}
            max={field.max}
            step="any"
            value={value ?? ""}
            onChange={(e) => set(e.target.value === "" ? undefined : Number(e.target.value))}
            aria-describedby={`${id}-note`}
            className={cn(box, "tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none", field.unit && "pr-24")}
          />
          {field.unit && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">{field.unit}</span>}
        </div>
      )}
      <div id={`${id}-note`}>
        {field.low !== undefined && (
          <div className="mt-2.5 space-y-1.5">
            <RangeBar field={field} value={value} />
            <RangeNote field={field} value={value} />
          </div>
        )}
        {wrong && !field.options && (
          <p className="mt-1 text-sm font-bold text-outside">
            Enter a number from {field.min} to {field.max}
          </p>
        )}
        {field.help && <p className="mt-1 text-sm text-muted-foreground">{field.help}</p>}
      </div>
    </div>
  )
}

const valid = (f: Field, v?: number) => v !== undefined && !Number.isNaN(v) && (f.options ? f.options.some(([o]) => o === v) : v >= f.min! && v <= f.max!)

export function Assessment({ check }: { check: Check }) {
  const fields = fieldsOf(check)
  const [values, setValues] = useState<Values>({})
  const [fromReport, setFromReport] = useState<string[]>([])
  const [tried, setTried] = useState(false)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const visit = useRef(0)
  const result = useRef<HTMLElement>(null)

  useEffect(() => {
    visit.current = Date.now()
    const again = sessionStorage.getItem(DRAFTS)
    sessionStorage.removeItem(DRAFTS)
    const saved = again ? (JSON.parse(again) as { check: string; values: Values }) : null
    if (saved?.check === check.id) return setValues(saved.values)
    const report = readReport()
    const found = fields.filter((f) => f.lab && report[f.lab] !== undefined && valid(f, report[f.lab]))
    setValues(Object.fromEntries(found.map((f) => [f.key, report[f.lab!]])))
    setFromReport(found.map((f) => f.key))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [check.id])

  const missing = fields.filter((f) => !valid(f, values[f.key]))

  async function run(signal?: AbortSignal) {
    setBusy(true)
    setError("")
    try {
      const reply = await predict(check, values, signal)
      setAnswer(reply)
      saveResult({ id: visit.current, check: check.id, risk: reply.risk, label: reply.label, values })
      return true
    } catch (e) {
      if (!(e instanceof ApiError)) return false
      setError(e.message)
    } finally {
      if (!signal?.aborted) setBusy(false)
    }
    return false
  }

  // After the first answer, every change is checked again, so people can ask "what if?"
  const answered = answer !== null
  useEffect(() => {
    if (!answered || missing.length) return
    const stop = new AbortController()
    const timer = setTimeout(() => run(stop.signal), 350)
    return () => {
      clearTimeout(timer)
      stop.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    if (missing.length) {
      const first = missing[0]
      document.getElementById(first.options && first.options.length <= 3 ? `f-${first.key}-${first.options[0][0]}` : `f-${first.key}`)?.focus()
      return
    }
    if (await run()) setTimeout(() => window.innerWidth < 1024 && result.current?.scrollIntoView({ behavior: "smooth" }), 50)
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <form onSubmit={submit} noValidate className="space-y-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Try an example:</span>
          {check.examples.map((x) => (
            <button
              type="button"
              key={x.name}
              onClick={() => {
                setValues(x.values)
                setFromReport([])
              }}
              className="min-h-10 rounded-full border bg-card px-4 font-bold hover:border-primary"
            >
              {x.name}
            </button>
          ))}
        </div>
        {fromReport.length > 0 && (
          <p className="rounded-lg bg-usual/40 px-4 py-3">
            <b>{fromReport.length} values came from your report.</b> Check them against the paper, then fill in the rest.
          </p>
        )}
        {check.groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-5 border-b pb-2 text-xl font-bold">{g.title}</h2>
            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {g.fields.map((f) => (
                <Input key={f.key} field={f} value={values[f.key]} wrong={(tried || (!f.options && values[f.key] !== undefined)) && !valid(f, values[f.key])} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />
              ))}
            </div>
            {values.suicidal_thoughts === 1 && g.fields.some((f) => f.key === "suicidal_thoughts") && <Helpline />}
          </section>
        ))}
        <div>
          <Button type="submit" size="lg" disabled={busy && !answered} className="h-14 w-full text-lg font-bold sm:w-auto sm:px-10">
            {busy && !answered && <Loader2 className="animate-spin" />}
            {answered ? "Check again" : "Check my values"}
          </Button>
          {tried && missing.length > 0 && (
            <p role="alert" className="mt-3 font-bold text-outside">
              {missing.length === 1 ? "One answer is" : `${missing.length} answers are`} still missing: {missing.slice(0, 3).map((f) => f.label).join(", ")}
              {missing.length > 3 && " and more"}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 font-bold text-outside">
              {error}
            </p>
          )}
        </div>
      </form>

      <aside ref={result} className="scroll-mt-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto" aria-live="polite">
        {answer ? <Result check={check} values={values} answer={answer} busy={busy} /> : <Before check={check} filled={fields.length - missing.length} total={fields.length} />}
      </aside>
    </div>
  )
}

function Helpline() {
  return (
    <div role="alert" className="mt-6 rounded-xl bg-primary p-5 text-primary-foreground">
      <p className="text-lg font-bold">You don’t have to handle this alone.</p>
      <p className="mt-1">Tele-MANAS is free, private and open day and night, in India. In danger right now, call 112.</p>
      <a href="tel:14416" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-card px-4 text-lg font-bold text-foreground">
        <Phone className="h-5 w-5" /> Call 14416
      </a>
    </div>
  )
}

function Before({ check, filled, total }: { check: Check; filled: number; total: number }) {
  return (
    <div className="rounded-xl border bg-card p-6">
      <p className="text-lg font-bold">
        {filled} of {total} answers
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-[width]" style={{ width: `${(filled / total) * 100}%` }} />
      </div>
      <p className="mt-5 font-bold">You need</p>
      <p>{check.needs}</p>
      <p className="mt-4 font-bold">Know this first</p>
      <p>{check.limit}</p>
    </div>
  )
}

function Result({ check, values, answer, busy }: { check: Check; values: Values; answer: Answer; busy: boolean }) {
  const fields = fieldsOf(check)
  const high = answer.risk >= 0.5
  const name = (key: string) => fields.find((f) => f.key === key)
  const factors = answer.factors.filter((f) => Math.abs(f.effect) >= 0.01 && name(f.field)).slice(0, 5)
  // Small effects must look small, so the longest bar is never shorter than 0.3 of the scale
  const top = Math.max(...factors.map((f) => Math.abs(f.effect)), 0.3)
  const outside = fields.filter((f) => side(f, values[f.key]))
  return (
    <div className="rounded-xl border bg-card p-6">
      <p className="text-muted-foreground">{check.name}</p>
      <p className={cn("mt-1 text-4xl font-bold tracking-tight", high ? "text-outside" : "text-inside")}>{high ? "Higher risk" : "Lower risk"}</p>
      {answer.label && <p className="mt-1 text-lg">{answer.label}</p>}
      <div className={cn("mt-5 transition-opacity", busy && "opacity-50")}>
        <div className="relative h-3 rounded-full bg-gradient-to-r from-inside via-muted to-outside">
          <div className="absolute top-1/2 h-6 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-2 ring-card transition-[left] duration-700" style={{ left: `${Math.min(99, Math.max(1, answer.risk * 100))}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-sm text-muted-foreground">
          <span>Like healthy people</span>
          <span>Like ill people</span>
        </div>
      </div>

      {factors.length > 0 && (
        <>
          <h3 className="mt-6 text-lg font-bold">What moved the answer</h3>
          <p className="text-sm text-muted-foreground">Compared with a healthy person</p>
          <ul className="mt-3 space-y-3">
            {factors.map((f) => (
              <li key={f.field}>
                <div className="flex justify-between gap-3">
                  <span>{name(f.field)!.label}</span>
                  <span className="tabular-nums text-muted-foreground">{show(name(f.field)!, values[f.field] ?? 0)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div className={cn("h-full rounded-full transition-[width] duration-700", f.effect > 0 ? "bg-outside" : "bg-inside")} style={{ width: `${(Math.abs(f.effect) / top) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {factors.some((f) => f.effect < 0) && <p className="mt-2 text-sm text-muted-foreground">Red raised it, green lowered it.</p>}
        </>
      )}

      {outside.length > 0 && (
        <>
          <h3 className="mt-6 text-lg font-bold">Outside the usual range</h3>
          {!high && <p className="text-sm">The model sees lower risk, but show these to a doctor anyway.</p>}
          <ul className="mt-3 space-y-4">
            {outside.map((f) => (
              <li key={f.key}>
                <div className="mb-2 flex justify-between gap-3">
                  <span>{f.label}</span>
                  <b className="tabular-nums">{show(f, values[f.key]!)}</b>
                </div>
                <RangeBar field={f} value={values[f.key]} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Explanation check={check} values={values} answer={answer} outside={outside.map((f) => `${f.label} ${show(f, values[f.key]!)}, usual ${f.low} to ${f.high}`)} factors={factors.filter((f) => f.effect > 0).map((f) => name(f.field)!.label)} />
      <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">This compares you with the people in one dataset. It isn’t a diagnosis, and only a doctor can give you one.</p>
    </div>
  )
}

function Explanation({ check, values, answer, outside, factors }: { check: Check; values: Values; answer: Answer; outside: string[]; factors: string[] }) {
  const [text, setText] = useState("")
  const [state, setState] = useState<"ready" | "busy" | "off">("ready")
  useEffect(() => {
    setText("")
    setState((s) => (s === "off" ? s : "ready"))
  }, [answer])

  async function write() {
    setState("busy")
    try {
      const { text } = await api<{ text: string }>("/explain", {
        title: `Screening for: ${check.name}`,
        answer: `${answer.risk >= 0.5 ? "Higher" : "Lower"} risk${answer.label ? `, ${answer.label.toLowerCase()}` : ""}. Limit of this model: ${check.limit}`,
        values: fieldsOf(check).filter((f) => values[f.key] !== undefined).map((f) => `${f.label}: ${show(f, values[f.key]!)}`),
        pushed_up: factors,
        out_of_range: outside,
      })
      setText(text)
      setState("ready")
    } catch {
      setState("off")
    }
  }

  if (text) return <div className="mt-6 whitespace-pre-line border-t pt-5 leading-relaxed">{text}</div>
  return (
    <div className="mt-6">
      <Button variant="outline" className="h-12 w-full text-base font-bold" onClick={write} disabled={state !== "ready"}>
        {state === "busy" && <Loader2 className="animate-spin" />}
        {state === "busy" ? "Writing" : "Explain this in plain words"}
      </Button>
      {state === "off" && <p className="mt-2 text-sm text-muted-foreground">Written explanations aren’t available right now. Everything above still works.</p>}
    </div>
  )
}

export function openAgain(check: string, values: Values) {
  sessionStorage.setItem(DRAFTS, JSON.stringify({ check, values }))
}
