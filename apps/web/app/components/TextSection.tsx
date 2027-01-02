import { FC, ReactNode } from 'react'

// One part of a page that's all words (privacy, terms, deleting an account): its title beside the text, as on Settings,
// or over it until there's room. The rule above it runs the page's full width; the text keeps to a comfortable line.
const TextSection: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <section className="grid gap-2 border-t py-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-16">
    <h2 className="section-title">{title}</h2>
    <div className="flex max-w-prose flex-col gap-3 text-sm text-neutral-600 dark:text-neutral-300/90 sm:text-base">{children}</div>
  </section>
)

export default TextSection
