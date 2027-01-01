import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Assessment } from "@/components/assessment"
import { checks, findCheck } from "@/lib/checks"

type Props = { params: Promise<{ check: string }> }

export const dynamicParams = false
export const generateStaticParams = () => checks.map((c) => ({ check: c.id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const check = findCheck((await params).check)
  return { title: `${check?.name} check`, description: check?.summary }
}

export default async function CheckPage({ params }: Props) {
  const check = findCheck((await params).check)
  if (!check) notFound()
  return (
    <main className="container flex-1 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{check.name}</h1>
      <p className="mb-8 mt-2 text-lg text-muted-foreground">{check.summary}</p>
      <Assessment check={check} />
    </main>
  )
}
