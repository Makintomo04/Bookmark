import { Stack } from "expo-router";
import { useTheme } from "@/lib/theme";

// The signed-out screens. New: welcome, pick a book, your place in it, then save it with an account. Back again:
// sign in, an email link, or a password reset. The staged ones draw their own way back.

// Opened from an emailed link that didn't work, they still have the welcome screen behind them to go back to.
export const unstable_settings = { anchor: "index" };

export default function AuthLayout() {
  const { colors, fonts } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTitle: "",
        headerBackButtonDisplayMode: "minimal",
        headerTintColor: colors.foreground,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontFamily: fonts.sansSemibold },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="pick" options={{ headerShown: false }} />
      <Stack.Screen name="place" options={{ headerShown: false, animation: "fade" }} />
      <Stack.Screen name="save" options={{ headerShown: false, animation: "fade" }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false }} />
    </Stack>
  );
}
