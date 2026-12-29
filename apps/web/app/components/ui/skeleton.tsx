import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("motion-safe:animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

// One line of text. `className` sets the line's own height (h-5 for text-sm, h-4 for text-xs) and any margin the
// text has; `bar` is the letters in it. The bar is shorter than the line, so a skeleton built from these takes
// exactly the room its text will and nothing under it moves when the text lands.
function SkeletonLine({ className, bar }: { className?: string, bar?: string }) {
  return <div className={cn("flex items-center", className)}><Skeleton className={bar} /></div>
}

export { Skeleton, SkeletonLine }
