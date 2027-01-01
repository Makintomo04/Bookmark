"use client"
import { FC, useState } from 'react'
import { notify } from '@/lib/notify'
import Link from 'next/link'
import { Download, FileUp, Loader2 } from 'lucide-react'
import { Button } from '../ui/button'
import SettingsSection, { ActionRow } from './SettingsSection'

type Format = "json" | "csv"

const filenameFrom = (header: string | null, fallback: string) =>
  header?.match(/filename="?([^";]+)"?/)?.[1] ?? fallback

// Fetches the export and saves it, so a 401 or 429 shows a toast instead of downloading an error body.
const DataExport: FC<{ disabled?: boolean }> = ({ disabled }) => {
  const [pending, setPending] = useState<Format | null>(null)

  const download = async (format: Format) => {
    setPending(format)
    try {
      const res = await fetch(`/api/export?format=${format}`)
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || "Couldn't export your data. Try again.")
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filenameFrom(res.headers.get("Content-Disposition"), `bookmark-export.${format}`)
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Couldn't export your data. Try again.", { retry: () => download(format) })
    } finally {
      setPending(null)
    }
  }

  const button = (format: Format, name: string) => (
    <Button type="button" variant="outline" disabled={disabled || pending !== null} onClick={() => download(format)} aria-label={name} className="gap-2">
      {pending === format ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Download size={16} aria-hidden />}
      Download
    </Button>
  )

  return (
    <SettingsSection title="Your data" line="Your data is yours: take it anywhere, anytime.">
      <ActionRow label="Download my data (JSON)" hint="Everything in your account.">{button("json", "Download my data (JSON)")}</ActionRow>
      <ActionRow label="Export books (CSV)" hint="Uses Goodreads' columns, so apps that import from Goodreads can read it.">{button("csv", "Download: export books (CSV)")}</ActionRow>
      <ActionRow label="Import" hint="Bring your books from Goodreads or StoryGraph.">
        <Button asChild variant="outline" className="gap-2"><Link href="/import"><FileUp size={16} aria-hidden />Import books</Link></Button>
      </ActionRow>
    </SettingsSection>
  )
}

export default DataExport
