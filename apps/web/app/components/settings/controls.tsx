"use client"
import { FC } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Segmented as SegmentedControl } from '@/app/components/ui/segmented'
import { Switch } from '@/app/components/ui/switch'
import { GENRES } from '@/lib/genres'
import type { Option } from '@bookmark/shared/settingsCopy'

// The options and hints live in packages/shared, so the mobile app's settings say the same.
export { INVITE_HINT, INVITE_OPTIONS, LIST_OPTIONS, PROFILE_HINT, PROFILE_OPTIONS, REVIEW_COMMENT_HINT, REVIEW_COMMENT_OPTIONS, REVIEW_OPTIONS, type Option } from '@bookmark/shared/settingsCopy'

export const Segmented = <T extends string>({ id, label, options, value, onChange, disabled }: {
  id: string
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  disabled: boolean
}) => (
  <div className="flex flex-col gap-2">
    <span id={id} className="text-sm font-medium">{label}</span>
    <SegmentedControl labelledBy={id} options={options} value={value} onChange={onChange} disabled={disabled} fill="phone" />
  </div>
)

export const Toggle: FC<{ label: string; hint: string; checked: boolean; onChange: (checked: boolean) => void; disabled: boolean }> = (props) => <Switch end {...props} />

// Favourite genres as toggling pills, shared by onboarding (`large`, where they're the whole question) and Settings.
export const GenreChips: FC<{ value: string[]; onChange: (value: string[]) => void; disabled: boolean; labelledBy: string; large?: boolean }> = ({ value, onChange, disabled, labelledBy, large }) => (
  <div role="group" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
    {GENRES.map((genre) => {
      const on = value.includes(genre.slug)
      return (
        <button
          key={genre.slug}
          type="button"
          aria-pressed={on}
          disabled={disabled}
          onClick={() => onChange(on ? value.filter((g) => g !== genre.slug) : [...value, genre.slug])}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
            large ? "h-11 px-4 pointer-fine:h-10" : "h-8 px-3",
            on ? "border-foreground bg-foreground text-background" : "border-input hover:border-foreground"
          )}
        >
          {on && <Check size={14} aria-hidden />}
          {genre.label}
        </button>
      )
    })}
  </div>
)
