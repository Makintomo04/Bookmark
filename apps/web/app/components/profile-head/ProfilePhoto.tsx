import { FC } from 'react'
import Image from 'next/image'
import { Camera } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getReaderTier } from '@/lib/readerTier'
import InitialAvatar, { avatarColour } from '@/app/components/profile/InitialAvatar'
import { PHOTO_SIZE } from './Band'

interface ProfilePhotoProps {
  image?: string | null
  name: string
  colour?: string | null
  booksRead: number
  // Plus members get the rounded square; everyone else a circle.
  square?: boolean
  // Your own profile: opens the picture, or with none yet the place to add one.
  onOpen?: () => void
  onAdd?: () => void
}

// The big picture on the left of a profile's opening line (BOO-118): their photo, or the initial of the name in that
// line, on their colour and lettered as on every other avatar (InitialAvatar). Framed in their tier's metal from ten
// books, and in nothing before that, so someone new isn't shown the lack of one. Everywhere else a reader's picture is a
// TierAvatar.
const ProfilePhoto: FC<ProfilePhotoProps> = ({ image, name, colour, booksRead, square = false, onOpen, onAdd }) => {
  const tier = getReaderTier(booksRead)
  const accent = avatarColour(colour)
  const adding = !image && !!onAdd
  const outer = square ? "rounded-[28%]" : "rounded-full"
  // The curves stay concentric: 28% less the frame's own width.
  const inner = square ? (tier ? "rounded-[25%]" : "rounded-[28%]") : "rounded-full"
  const body = (
    <span className={cn("tier-frame relative block", PHOTO_SIZE, outer)}
      style={tier ? { background: `linear-gradient(135deg, ${tier.light}, ${tier.colour} 45%, ${tier.shade})` } : undefined}
      title={tier && !adding ? `${tier.label} reader: ${tier.minBooks}+ books read` : undefined}>
      {tier?.shimmer && <span aria-hidden className={cn("tier-shimmer absolute inset-0", outer, tier.key === "diamond" && "tier-shimmer-diamond")} />}
      <span className={cn("absolute overflow-hidden", tier ? "inset-[5%] md:inset-[3.5%]" : "inset-0", inner)}
        style={image ? undefined : { background: `radial-gradient(120% 120% at 20% 0, color-mix(in srgb, ${accent} 78%, #fff), ${accent} 48%, color-mix(in srgb, ${accent} 72%, #000))` }}>
        {image
          ? <Image src={image} alt={onOpen ? "" : `${name}'s photo`} fill priority sizes="(min-width: 1024px) 192px, (min-width: 768px) 160px, 96px" className="object-cover" />
          // The lit colour above shows through in place of the flat one.
          : <InitialAvatar username={name} favColour={colour} label={adding ? undefined : `${name}'s initial`} className="!bg-transparent" />}
      </span>
      {tier && <span className="sr-only">{tier.label} reader</span>}
      {/* A camera sitting on the photo's edge at the lower right, clear of the initial: centred on the curve, which a
          rounded square's corner puts nearer the outside. */}
      {adding && (
        <span className={cn("absolute grid size-9 translate-x-1/2 translate-y-1/2 place-items-center rounded-full bg-white text-neutral-950 shadow-[0_2px_8px_rgb(0_0_0/0.25)] transition group-hover:scale-105 motion-reduce:transition-none md:size-11", square ? "bottom-[8%] right-[8%]" : "bottom-[14.6%] right-[14.6%]")}>
          <Camera aria-hidden className="size-[17px] md:size-5" /><span className="sr-only">Add a photo</span>
        </span>
      )}
    </span>
  )
  const press = adding ? onAdd : image ? onOpen : undefined
  if (!press) return <div className="w-fit">{body}</div>
  return (
    <button type="button" onClick={press} aria-label={adding ? undefined : "View profile picture"} title={adding ? "Add a photo" : undefined}
      className={cn("group block w-fit shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", outer)}>
      {body}
    </button>
  )
}

export default ProfilePhoto
