// Shared by the sections of the Discover page, so they read as one page.

export const discoverHeadingClass = "font-display text-[22px] font-semibold leading-tight text-balance break-words sm:text-[26px]"

// The front table that opens the page (FrontTable.tsx, FrontTableSkeleton.tsx): its title, the row the books stand
// in (--bw is the front cover's width), and its edge, from one side of the screen to the other.
export const tableHeadingClass = "font-display text-[28px] font-semibold leading-[1.15] text-balance break-words sm:text-[34px]"
export const tableClass = "relative mt-6 h-[calc(var(--bw)*1.5)] [--bw:196px] [--gap:14px] md:[--bw:248px] md:[--gap:22px]"
export const tableEdgeClass = "mx-[calc(50%-50vw)] h-2.5 bg-gradient-to-b from-neutral-200 to-neutral-300 shadow-[0_12px_24px_rgb(8_11_16/0.14)] dark:from-neutral-700 dark:to-neutral-800 dark:shadow-[0_12px_24px_rgb(8_11_16/0.3)]"

export const roundButtonClass = "grid size-11 shrink-0 place-items-center rounded-full border border-neutral-400 dark:border-neutral-600 transition hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"

// The ledge a row of books stands on.
export const ledgeClass = "border-neutral-200 dark:border-neutral-800"
