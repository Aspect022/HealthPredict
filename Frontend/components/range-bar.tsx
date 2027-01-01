import { type Field, side } from "@/lib/checks"
import { cn } from "@/lib/utils"

/** Where a value sits compared with the usual range, drawn like the margin of a lab report. */
export function RangeBar({ field, value, className }: { field: Field; value?: number; className?: string }) {
  if (field.low === undefined || field.high === undefined) return null
  // The usual range always fills the middle third, so bars can be compared with each other
  const width = field.high - field.low
  const place = (v: number) => Math.min(98, Math.max(2, 33.3 + ((v - field.low!) / width) * 33.3))
  const where = side(field, value)
  return (
    <div className={cn("relative h-2 rounded-full bg-muted", className)} aria-hidden>
      <div className="absolute inset-y-0 left-1/3 w-1/3 bg-usual" />
      {value !== undefined && (
        <div
          className={cn("absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card transition-[left] duration-500", where ? "bg-outside" : "bg-inside")}
          style={{ left: `${place(value)}%` }}
        />
      )}
    </div>
  )
}

export function RangeNote({ field, value }: { field: Field; value?: number }) {
  if (field.low === undefined || field.high === undefined) return null
  const where = side(field, value)
  return (
    <span className={cn("text-sm", where ? "font-bold text-outside" : "text-muted-foreground")}>
      {where ? (where > 0 ? "Above usual" : "Below usual") : "Usual"} {field.low.toLocaleString("en-IN")} to {field.high.toLocaleString("en-IN")}
    </span>
  )
}
