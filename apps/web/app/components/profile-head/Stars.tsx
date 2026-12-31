import { FC, useId } from 'react'
import { starClip } from '@bookmark/shared/rating'
import { cn } from '@/lib/utils'

const PATH = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"

// A rating to look at, in the colour of the words around it: on a profile the stars sit over covers and tinted tiles,
// where the brand red can't be read. For choosing a rating, and everywhere else, StarRating. Whole stars only, with the
// last one cut to its quarter, so 3.75 is three and most of a fourth.
const Stars: FC<{ value: number; size?: number; className?: string }> = ({ value, size = 16, className }) => {
  const id = useId().replace(/\W/g, '')
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={cn("inline-flex shrink-0", className)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - (n - 1)))
        const clip = `${id}-${n}`
        return (
          <svg key={n} aria-hidden viewBox="0 0 24 24" width={size} height={size}>
            <path d={PATH} fill="currentColor" opacity={0.28} />
            {fill > 0 && (
              <>
                {fill < 1 && <clipPath id={clip}><rect x="0" y="0" width={2 + 20 * starClip(fill)} height="24" /></clipPath>}
                <path d={PATH} fill="currentColor" clipPath={fill < 1 ? `url(#${clip})` : undefined} />
              </>
            )}
          </svg>
        )
      })}
    </span>
  )
}

export default Stars
