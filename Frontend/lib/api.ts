import { type Check, type Values, fieldsOf } from "@/lib/checks"

const BASE = `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "")}/api/v1`

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export async function api<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const form = body instanceof FormData
  const reply = await fetch(BASE + path, {
    method: "POST",
    headers: form ? undefined : { "Content-Type": "application/json" },
    body: form ? body : JSON.stringify(body),
    signal,
  }).catch((error) => {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new ApiError("The server did not answer. Check that the backend is running, then try again.", 0)
  })
  const data = await reply.json().catch(() => null)
  if (!reply.ok) throw new ApiError(typeof data?.detail === "string" ? data.detail : "Something went wrong. Please try again.", reply.status)
  return data as T
}

export type Answer = {
  prediction: 0 | 1
  risk: number
  label: string | null
  factors: { field: string; effect: number }[]
  model_version: string
}

export const predict = (check: Check, values: Values, signal?: AbortSignal) =>
  api<Answer>(
    `/predict/${check.id}`,
    Object.fromEntries(fieldsOf(check).map((f) => [f.key, f.log ? Math.log1p(values[f.key]!) : values[f.key]])),
    signal,
  )

// Everything a person enters stays in their own browser

export type Saved = { id: number; check: string; risk: number; label: string | null; values: Values }
const HISTORY = "healthpredict-results"
const REPORT = "healthpredict-report"

const read = <T,>(storage: () => Storage, key: string, empty: T): T => {
  try {
    return JSON.parse(storage().getItem(key) ?? "") as T
  } catch {
    return empty
  }
}

export const readHistory = () => read<Saved[]>(() => localStorage, HISTORY, [])
export const saveResult = (result: Saved) => localStorage.setItem(HISTORY, JSON.stringify([result, ...readHistory().filter((r) => r.id !== result.id)].slice(0, 50)))
export const clearHistory = () => localStorage.removeItem(HISTORY)
export const readReport = () => read<Record<string, number>>(() => sessionStorage, REPORT, {})
export const saveReport = (values: Record<string, number>) => sessionStorage.setItem(REPORT, JSON.stringify(values))
