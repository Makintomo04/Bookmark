"use client"
import { FC } from 'react'
import useSettings from '@/app/hooks/useSettings'
import { GenreChips, Toggle } from './controls'
import SettingsSection from './SettingsSection'

// The genres picked in onboarding, which choose the genre picks (lib/genrePicks.ts: the books Discover opens on, and
// a new shelf's suggestions) and the order of Discover's tiles.
const GenreSettings: FC = () => {
  const { settings, save, pending } = useSettings()
  return (
    <SettingsSection title="Your genres" titleId="settings-genres" line="They come first on Discover, and decide which books we suggest to you." loading={!settings}>
      {settings && (
        <>
          <GenreChips labelledBy="settings-genres" value={settings.favGenres} onChange={(v) => save("favGenres", v)} disabled={pending !== null} />
          <div>
            <Toggle
              label="Suggest books on my shelf"
              hint="Popular books from your genres, at the top of your shelf until it holds a few books."
              checked={!settings.hideShelfPicks}
              onChange={(v) => save("hideShelfPicks", !v)}
              disabled={pending !== null}
            />
          </div>
        </>
      )}
    </SettingsSection>
  )
}

export default GenreSettings
