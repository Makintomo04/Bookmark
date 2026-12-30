import { StyleSheet, View } from "react-native";
import { Ribbon } from "@/components/ui/Ribbon";
import { Text } from "@/components/ui/Text";

// The top of every signed-out screen: the ribbon hanging off the edge of the page, the title, and a line under it.
export function AuthHead({ title, lede }: { title: string; lede?: string }) {
  return (
    <View style={styles.head}>
      <Ribbon />
      <View style={styles.words}>
        <Text variant="poster" accessibilityRole="header">{title}</Text>
        {lede && <Text variant="muted">{lede}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: 24, marginBottom: 8 },
  words: { gap: 6 },
});
