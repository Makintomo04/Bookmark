import { StyleSheet, View } from "react-native";
import { router, usePathname } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { AuthHead } from "@/components/auth/AuthHead";
import { Button } from "@/components/ui/Button";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { webUrl } from "@/lib/config";

// A Bookmark link to a page the app has no screen for, such as a reader's yearly wrap: the phone hands the
// app every /u/ address. The website has them all, so that's the way on.
export default function NotFound() {
  const path = usePathname();
  return (
    <Screen edges={["top", "bottom", "left", "right"]}>
      <View style={styles.page}>
        <AuthHead title="Only on the website" />
        <Text style={{ lineHeight: 24 }}>The app doesn’t have this page yet, but the Bookmark website does.</Text>
        <View style={styles.actions}>
          <Button title="Open the website" variant="inverse" onPress={() => WebBrowser.openBrowserAsync(webUrl(path))} />
          <Button title="Back to Bookmark" variant="outline" onPress={() => router.replace("/")} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  actions: { gap: 12, marginTop: 8 },
});
