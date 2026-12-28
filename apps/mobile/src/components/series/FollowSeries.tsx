import { useState } from "react";
import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Text } from "@/components/ui/Text";
import { ApiError } from "@/lib/api";
import { setFollowingSeries } from "@/lib/series";
import { useTheme } from "@/lib/theme";

// Follow series / Following series (the web's FollowSeriesButton). Free for every reader.
export function FollowSeries({ name, author, following, refreshKey, quiet = false }: {
  name: string;
  author: string;
  following: boolean;
  // The screen's SWR key, refreshed after the change so `following` comes back updated.
  refreshKey?: string;
  // A muted text link beside the series' heading, like See all, rather than a button of its own (author pages).
  quiet?: boolean;
}) {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const toggle = async () => {
    setBusy(true);
    setNote(null);
    try {
      await setFollowingSeries({ name, author }, !following, refreshKey);
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : following ? `Couldn't unfollow ${name}. Try again.` : `Couldn't follow ${name}. Try again.`);
    } finally {
      setBusy(false);
    }
  };

  const title = following ? "Following series" : "Follow series";
  const label = following ? `Following ${name}` : `Follow ${name}`;
  const hint = following ? `Unfollows ${name}` : undefined;

  return (
    <View style={{ gap: 8, alignItems: quiet ? "flex-end" : "flex-start" }}>
      {quiet ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={hint}
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          hitSlop={12}
          onPress={toggle}
          style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 4, opacity: busy || pressed ? 0.6 : 1 })}
        >
          {following && <Check size={16} color={colors.mutedForeground} />}
          <Text variant="muted">{title}</Text>
        </Pressable>
      ) : (
        <Button title={title} variant="outline" loading={busy} onPress={toggle} accessibilityLabel={label} accessibilityHint={hint} />
      )}
      {note ? <Notice tone="error" message={note} /> : null}
    </View>
  );
}
