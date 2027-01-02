import { CSSProperties, FC } from 'react'
import { cn } from '@/lib/utils'
import { profileLight } from '@/lib/profileLight'

// The light at the top of a profile, in the reader's favourite colour (lib/profileLight.ts). It was the cover of the
// book they were on, which made for a different page every week and a muddy one for a brown cover. `quiet` under a
// banner they uploaded, which is the picture there. The page's wrapper is what it's placed against
// (u/[username]/page.tsx), and it runs up behind the site's header.
const ProfileGlow: FC<{ colour?: string | null; quiet?: boolean }> = ({ colour, quiet = false }) => {
  const { hue, beside, chroma } = profileLight(colour)
  return <div aria-hidden className={cn("profile-glow", quiet && "opacity-80 dark:opacity-60")} style={{ "--light-hue": hue, "--light-beside": beside, "--light-chroma": chroma } as CSSProperties} />
}

export default ProfileGlow
