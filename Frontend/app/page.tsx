import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { ReportUpload } from "@/components/report-upload"
import { checks } from "@/lib/checks"

export default function Home() {
  return (
    <main className="container flex-1 pb-20">
      <section className="grid items-center gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_28rem] lg:py-20">
        <div>
          <h1 className="max-w-[14ch] text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">What do my test results say?</h1>
          <p className="mt-6 max-w-[46ch] text-xl text-muted-foreground">Put in the numbers from your report. See which ones are unusual, what they point to, and what to ask your doctor.</p>
        </div>
        <ReportUpload />
      </section>

      <section aria-labelledby="checks">
        <h2 id="checks" className="text-2xl font-bold">
          Or choose a check
        </h2>
        <ul className="mt-5 grid border-t md:grid-cols-2 md:gap-x-10">
          {checks.map((c) => (
            <li key={c.id} className="border-b">
              <Link href={`/${c.id}`} className="group flex items-center justify-between gap-4 py-5">
                <span>
                  <span className="block text-xl font-bold group-hover:text-primary">{c.name}</span>
                  <span className="block text-muted-foreground">{c.needs}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
