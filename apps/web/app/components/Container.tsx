import { cn } from '@/lib/utils'
import { FC } from 'react'

interface ContainerProps {
  children: React.ReactNode,
  className?: string
}

// The one page width, on every page: the whole screen up to 1200px (theme.container in tailwind.config.ts), then
// centred, so a wide monitor gets margins and not a stretched page. No page picks its own. What's on it fills the
// width, so its cards, rows and rules end under the avatar in the header. Inside that, only these stop short:
//  - words, at a comfortable line (max-w-prose, or max-w-2xl for a line or two under a title)
//  - a field or a button, at a size that suits what goes in it
//  - an invite or an empty page, which is a few centred lines with nothing beside them
// A page with too little to fill a row puts two things side by side from lg up, as the import page and a review do.
// scripts/test/pageWidth.test.ts holds pages to this.
//
// The page's two lines. Everything you read or tap (the logo, headings, an avatar, a shelf) sits on the inner
// line: 16px from the screen on a phone, 32px inside the page's outer edge from sm up. Page-wide surfaces
// (a profile's banner) reach out to the outer edge with BLEED: the screen's edge on a phone.
const Container: FC<ContainerProps> = ({ children, className }) => (
  <div className={cn('container mx-auto px-4 sm:px-12', className)}>
    {children}
  </div>
)

// Pulls a surface from the inner line out to the outer edge (see Container).
export const BLEED = '-mx-4 sm:-mx-8'

// The gap between the header and a page's title. The layout already leaves room above the footer.
export const PAGE_TOP = 'mt-8 sm:mt-12'

export default Container
