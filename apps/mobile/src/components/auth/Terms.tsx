import { StyleSheet } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { Text } from "@/components/ui/Text";
import { webUrl } from "@/lib/config";
import { useTheme } from "@/lib/theme";

// Wherever an account can be made.
export function Terms() {
  const { colors } = useTheme();
  return (
    <Text variant="small">
      By signing up, you agree to our{" "}
      <Text variant="small" accessibilityRole="link" style={[styles.link, { color: colors.foreground }]} onPress={() => WebBrowser.openBrowserAsync(webUrl("/terms"))}>Terms</Text> and{" "}
      <Text variant="small" accessibilityRole="link" style={[styles.link, { color: colors.foreground }]} onPress={() => WebBrowser.openBrowserAsync(webUrl("/privacy"))}>Privacy Policy</Text>.
    </Text>
  );
}

const styles = StyleSheet.create({
  // With a colour of their own (above): Android leaves the underline off words the sentence's own colour.
  link: { textDecorationLine: "underline" },
});
