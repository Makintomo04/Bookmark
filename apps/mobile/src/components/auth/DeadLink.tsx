import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, type Href } from "expo-router";
import { AuthHead } from "@/components/auth/AuthHead";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useAuth, useTypedEmail } from "@/lib/auth";

// An emailed link that has expired, been used or lost its ending: says so, then gets the reader a new one
// with their email already filled in. Someone who's signed in anyway only needs the way back.
export function DeadLink({ message, email, newLink }: { message: string; email?: string; newLink: { title: string; to: Href } }) {
  const signedIn = useAuth((s) => s.status === "signedIn");
  const [leaving, setLeaving] = useState(false);
  const go = (to: Href) => {
    setLeaving(true);
    if (email) useTypedEmail.getState().setEmail(email);
    router.replace(to, { withAnchor: true });
  };
  return (
    <View style={styles.page}>
      <AuthHead title={"That link didn’t work"} />
      <Text style={{ lineHeight: 24 }}>{signedIn ? "It has expired or already been used. You’re signed in, so there’s nothing else to do." : message}</Text>
      <View style={styles.actions}>
        {signedIn ? (
          <Button title="Back to Bookmark" disabled={leaving} onPress={() => router.replace("/")} />
        ) : (
          <>
            <Button title={newLink.title} disabled={leaving} onPress={() => go(newLink.to)} />
            {newLink.to !== "/sign-in" && <Button title="Back to sign in" variant="outline" disabled={leaving} onPress={() => go("/sign-in")} />}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  actions: { gap: 12, marginTop: 8 },
});
