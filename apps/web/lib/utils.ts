import { type ClassValue, clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Our own shadows (tailwind.config.ts). Without this, tailwind-merge reads them as shadow colours, and
// cn("shadow-sm", "shadow-card") keeps both.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { shadow: [{ shadow: ["well", "card", "up", "float", "button", "book", "book-lg"] }] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
