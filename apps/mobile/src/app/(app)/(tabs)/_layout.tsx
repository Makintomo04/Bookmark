import { Tabs } from "expo-router";
import { BookOpen, Compass, Ellipsis, Newspaper, UsersRound } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/lib/theme";

// The signed-in app. Library is your own profile, as on the web; More holds stats, Wrapped,
// achievements, favourites, Plus and settings.
export default function TabsLayout() {
  const { colors, fonts, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.foreground,
        tabBarInactiveTintColor: colors.mutedForeground,
        // It stands in front of the page, so its shadow falls upwards, as on the web (TabBar.tsx).
        // The default bar is 49 high, which cuts the bottom off a 12pt label.
        tabBarStyle: { height: 56 + insets.bottom, backgroundColor: colors.card, borderTopWidth: 0, elevation: 0, boxShadow: scheme === "dark" ? "inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 -4px 16px rgba(5, 8, 12, 0.4)" : "0 -1px 0 rgba(10, 10, 10, 0.04), 0 -4px 16px rgba(10, 10, 10, 0.08)" },
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 12, lineHeight: 16 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Library", tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} /> }} />
      <Tabs.Screen name="feed" options={{ title: "Feed", tabBarIcon: ({ color, size }) => <Newspaper color={color} size={size} /> }} />
      <Tabs.Screen name="circles" options={{ title: "Circles", tabBarIcon: ({ color, size }) => <UsersRound color={color} size={size} /> }} />
      <Tabs.Screen name="discover" options={{ title: "Discover", tabBarIcon: ({ color, size }) => <Compass color={color} size={size} /> }} />
      <Tabs.Screen name="more" options={{ title: "More", tabBarIcon: ({ color, size }) => <Ellipsis color={color} size={size} /> }} />
    </Tabs>
  );
}
