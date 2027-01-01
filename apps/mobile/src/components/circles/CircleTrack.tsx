import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { stackAvatars } from "@bookmark/shared/buddyReads";
import { Avatar } from "@/components/profile/Avatar";
import { Text } from "@/components/ui/Text";
import type { CircleSummary } from "@/lib/circles";
import { useTheme } from "@/lib/theme";

const SIZES = { avatar: 32, you: 40 };
const RING = 2;

// Who's where in a circle, at a glance (the web's CircleTrack): a groove filled to your page, with everyone on it. Drawn
// for the eye; the words beside it say the same. On a tile in the book's colours your part is white.
export function CircleTrack({ members, progress }: { members: (CircleSummary["members"][number] & { isYou?: boolean })[]; progress: number }) {
  const { colors, layer, shadows } = useTheme();
  const [width, setWidth] = useState(0);
  const tint = layer === "tint";
  const ring = tint ? "#ffffff" : colors.surface;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.track}>
      <View style={[styles.rail, { backgroundColor: tint ? "rgba(255,255,255,0.24)" : colors.well, boxShadow: tint ? undefined : shadows.well }]}>
        <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, progress))}%`, backgroundColor: tint ? "#ffffff" : colors.brand }]} />
      </View>
      {width > 0 && stackAvatars(members, width, SIZES).map(({ lead, rest, x }) => {
        const size = lead.isYou ? SIZES.you : SIZES.avatar;
        return (
          <View key={lead.userId} style={[styles.spot, { left: x - size / 2, top: 20 - size / 2, zIndex: lead.isYou ? 1 : 0 }]}>
            <View style={{ padding: RING, margin: -RING, borderRadius: size, backgroundColor: ring }}>
              <Avatar image={lead.image} name={lead.username} colour={lead.favColour} size={size} />
            </View>
            {rest.length > 0 && <View style={[styles.more, { borderColor: ring }]}><Text variant="small" style={styles.count}>+{rest.length}</Text></View>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 40 },
  rail: { position: "absolute", left: 0, right: 0, top: 16, height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  spot: { position: "absolute" },
  more: { position: "absolute", top: -8, right: -12, minWidth: 24, height: 20, borderRadius: 10, borderWidth: RING, backgroundColor: "#404756", alignItems: "center", justifyContent: "center" },
  count: { color: "#ffffff", lineHeight: 16 },
});
