import { View } from "react-native";
import { entryState, isPageBook, positionLabel, type SeriesEntry, type SeriesTrack } from "@bookmark/shared/series";
import { Block, CoverStrip, CoverTile } from "@/components/bookPage/Block";
import { FollowSeries } from "@/components/series/FollowSeries";
import { Text } from "@/components/ui/Text";
import { openBook } from "@/lib/discover";

const COPY = (entry: SeriesEntry) => (entry.bookId ? { bookId: entry.bookId, status: entry.status ?? "" } : null);

// The series a book is in (the web book page's SeriesSection), on its page and on the reader's copy: its books in
// order, with where the reader has them, and Follow series. The row opens at this book, so book 7 isn't off the edge.
export function SeriesSection({ track, workId, position, cover, refreshKey }: {
  track: SeriesTrack;
  // The screen's own book: its work and its place in the series.
  workId: string | null;
  position: number | null;
  // Its cover, for when the series has none for it.
  cover?: string | null;
  refreshKey: string;
}) {
  const here = track.entries.findIndex((entry) => isPageBook(entry, { workId, position }));
  return (
    <Block title={track.name} action={<FollowSeries name={track.name} author={track.author} following={track.following} refreshKey={refreshKey} quiet />}>
      <CoverStrip startAt={here}>
        {track.entries.map((entry, i) => {
          const state = entryState(entry, track, i === here);
          const place = positionLabel(entry.position);
          return (
            <CoverTile
              key={entry.workId}
              book={i === here ? { ...entry, coverUrl: entry.coverUrl ?? cover ?? null } : entry}
              note={[place, state && place ? state.charAt(0).toLowerCase() + state.slice(1) : state].filter(Boolean).join(" · ") || entry.author}
              label={[place, entry.title, state].filter(Boolean).join(", ")}
              onPress={i === here ? undefined : () => openBook(entry, COPY(entry))}
            />
          );
        })}
      </CoverStrip>
      {!track.started && !track.following && (
        <View><Text variant="muted">Follow it to keep it in your series tracker before you{"’"}ve started.</Text></View>
      )}
    </Block>
  );
}
