"use client"
import { FC } from 'react'
import { BookOpen, Headphones, Tablet } from 'lucide-react'
import { Segmented } from '@/app/components/ui/segmented'
import { Label } from '../ui/label'

import { FORMAT_OPTIONS, type FormatChoice } from '@bookmark/shared/bookFormat'

// The format rules live in packages/shared, so the mobile app's forms send the same.
export { formatPayload, type FormatChoice } from '@bookmark/shared/bookFormat'

const ICONS: Record<FormatChoice, typeof BookOpen> = { PRINT: BookOpen, EBOOK: Tablet, AUDIOBOOK: Headphones }
const CHOICES = FORMAT_OPTIONS.map(({ value, label }) => {
  const Icon = ICONS[value]
  return { value, label: <><Icon size={16} aria-hidden /> {label}</> }
})

const FormatPicker: FC<{ value: FormatChoice, onChange: (next: FormatChoice) => void, disabled?: boolean }> = ({ value, onChange, disabled }) => (
  <div className="flex flex-col gap-2">
    <Label id="format-label">Format</Label>
    <Segmented fill labelledBy="format-label" options={CHOICES} value={value} onChange={onChange} disabled={disabled} className="max-w-sm" />
  </div>
)

export default FormatPicker
