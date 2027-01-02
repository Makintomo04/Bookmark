import { FC } from 'react'
import { GenreArt } from './GenreTile'
import { genreBackground, type Genre } from '@/lib/genres'
import { readableInk } from '@/lib/colour'
import Crumbs from '@/app/components/Crumbs'

// The genre page's back link and header: the Discover tile scaled up, with the same stored covers,
// so it can draw the moment the tile is clicked (the loading state uses it too).
const GenreHeader: FC<{ genre: Genre }> = ({ genre }) => (
  <div>
    <Crumbs label={genre.label} parent={{ path: "/discover", label: "Discover" }} />
    <div className="group relative mt-3 flex h-32 sm:h-40 items-end overflow-hidden rounded-2xl p-6 sm:p-8" style={{ background: genreBackground(genre.colour), color: readableInk(genre.colour) }}>
      <GenreArt genre={genre} size="hero" />
      <h1 className="page-title relative z-10 drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]">{genre.label}</h1>
    </div>
  </div>
)

export default GenreHeader
