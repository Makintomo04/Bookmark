import { CSSProperties, FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { nameplateStops, PLATE_INK } from '@/lib/nameplate'

interface NameplateProps {
  username: string
  // For its metal only, which is the frame's (ProfilePhoto).
  booksRead: number
  // The photo has its camera at the foot, so the plate hangs just under it instead of over the edge.
  clear?: boolean
  // What they are to Bookmark: the staff seal and the Plus badge, in words.
  children?: ReactNode
}

// Past this a handle is set smaller, and past the photo's width it takes a second line: it's how friends find someone,
// so it's never cut short.
const LONG_HANDLE = 18

// Whose photo it is: the handle on a plate fixed to the frame, as under a portrait, in the frame's own metal or plain
// white before there's a frame. On a phone the words are beside the photo, where a plate has nothing to be fixed to, so
// there it's only the handle.
const Nameplate: FC<NameplateProps> = ({ username, booksRead, clear = false, children }) => (
  <>
    <p style={{ "--plate": `linear-gradient(100deg, ${nameplateStops(booksRead).join(", ")})`, "--plate-ink": PLATE_INK } as CSSProperties}
      className={cn(
        "font-semibold [overflow-wrap:anywhere]",
        "md:relative md:mx-auto md:w-fit md:max-w-full md:rounded-lg md:bg-[image:var(--plate)] md:px-3.5 md:py-1.5 md:text-center md:leading-5 md:text-[color:var(--plate-ink)] md:shadow-[0_5px_16px_rgb(0_0_0/0.3),inset_0_1px_0_rgb(255_255_255/0.7),inset_0_-1px_0_rgb(0_0_0/0.16)]",
        username.length > LONG_HANDLE ? "text-sm md:text-xs md:leading-[18px]" : "text-base md:text-sm",
        clear ? "md:-mt-1.5" : "md:-mt-[17px]",
      )}>
      @{username}
    </p>
    {children && <p className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[13px] font-medium md:mt-3 md:justify-center">{children}</p>}
  </>
)

export default Nameplate
