import type { FC, ReactNode } from "react"
import { cn } from "@/lib/utils"

// The switch itself, with no words: a well when off, filled when on. Its edge is the 3:1 that a control needs.
const Track: FC<{ on: boolean; className?: string }> = ({ on, className }) => (
  <span aria-hidden className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-foreground" : "bg-well shadow-well ring-1 ring-inset ring-input", className)}>
    <span className={cn("absolute left-1 top-1 size-5 rounded-full shadow transition-transform motion-reduce:transition-none", on ? "translate-x-5 bg-background" : "bg-muted-foreground")} />
  </span>
)

// A setting that's on or off: the words, and the switch beside them. The whole row is the button. `end` puts the switch
// at the far side, for a list of settings; without it the switch comes first, for one choice in a form.
export const Switch: FC<{
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  hint?: ReactNode
  disabled?: boolean
  end?: boolean
  className?: string
}> = ({ checked, onChange, label, hint, disabled, end, className }) => (
  <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
    className={cn(
      "flex rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-layer disabled:opacity-60",
      hint ? "items-start" : "items-center",
      end ? "w-full flex-row-reverse justify-between gap-4" : "w-fit gap-3",
      className,
    )}>
    <Track on={checked} />
    <span className="min-w-0">
      <span className={cn("flex items-center gap-2 font-medium", !end && "text-sm", hint && "min-h-7")}>{label}</span>
      {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
    </span>
  </button>
)
