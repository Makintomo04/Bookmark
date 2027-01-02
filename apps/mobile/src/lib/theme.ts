import { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { brand, dark, hex, light, onLayer, radius, shadows, stage, type ThemeTokens } from "@bookmark/shared/tokens";

// The app's colours and type, from the same tokens as the web (packages/shared/src/tokens.ts), so the two
// can't drift. Dark-first: dark until the reader picks Light or Match device in More → Appearance, the
// same three choices as the web's appearance settings. The choice is kept per device, as on the web.

export type ThemePreference = "dark" | "light" | "system";

export const useThemePreference = create<{ preference: ThemePreference; setPreference: (p: ThemePreference) => void }>()(
  persist((set) => ({ preference: "dark", setPreference: (preference) => set({ preference }) }), {
    name: "bookmark.theme",
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

// `surface` is what's behind the words: the page, or the card or sheet they're on. It rings what's cut out of it.
function paletteOf(tokens: ThemeTokens, surface: string) {
  return {
    surface: hex(surface),
    well: hex(tokens.well),
    background: hex(tokens.background),
    foreground: hex(tokens.foreground),
    card: hex(tokens.card),
    cardUp: hex(tokens["card-up"]),
    float: hex(tokens.float),
    muted: hex(tokens.muted),
    mutedForeground: hex(tokens["muted-foreground"]),
    border: hex(tokens.border),
    input: hex(tokens.input),
    ring: hex(tokens.ring),
    danger: hex(tokens.danger),
    // One red per role: `brand` is the mark (logo, your progress, stars), `brandFill` is buttons with
    // white text, `brandText` is red words and links.
    brand: brand.DEFAULT,
    brandFill: hex(tokens.primary),
    brandFillPressed: brand["fill-hover"],
    brandText: hex(tokens["brand-text"]),
    onBrand: "#ffffff",
  };
}

// On a tile in its book's colours (TintTile), which is dark whichever the theme: white, and see-through greys.
const tint: ReturnType<typeof paletteOf> = {
  ...paletteOf(dark, dark.background),
  foreground: "#ffffff",
  mutedForeground: "rgba(255,255,255,0.9)",
  muted: "rgba(255,255,255,0.16)",
  border: "rgba(255,255,255,0.24)",
  input: "rgba(255,255,255,0.5)",
  well: "rgba(0,0,0,0.36)",
  brandText: "#ffffff",
};

// The page's colours, and the ones for what sits on a card or a sheet. In the dark each layer is lighter than the one
// under it, so it brings its own greys: the page's would be the card's own colour, and dividers would vanish.
const layersOf = (scheme: "dark" | "light", tokens: ThemeTokens) => ({
  page: paletteOf(tokens, tokens.background),
  card: paletteOf({ ...tokens, ...onLayer[scheme].card }, tokens.card),
  float: paletteOf({ ...tokens, ...onLayer[scheme].float }, tokens.float),
  tint,
});
const layers = { dark: layersOf("dark", dark), light: layersOf("light", light) } as const;

export const palettes = { dark: layers.dark.page, light: layers.light.page } as const;
export type Palette = (typeof palettes)["dark"];

// Which layer the components inside are on. Card and Sheet set it, and useTheme reads it, so a button or a field knows
// its greys without being told.
export type Layer = keyof (typeof layers)["dark"];
const LayerContext = createContext<Layer>("page");
export const OnLayer = LayerContext.Provider;

// Literata for display (titles, heroes, big numbers), Inter for everything else. Loaded in app/_layout.
export const fonts = {
  display: "Literata_600SemiBold",
  displayItalic: "Literata_400Regular_Italic",
  // The landing page's face, for the titles on the way in (welcome to onboarding). Inside the app it's Literata.
  poster: "YoungSerif_400Regular",
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemibold: "Inter_600SemiBold",
} as const;

export { stage };

// `card` is a card's corners, as on the web; the others are for what's inside one.
export const radii = { sm: radius - 4, md: radius - 2, lg: radius, card: radius * 2, pill: 999 } as const;

// `colors` are for the layer the component is on. A screen that draws straight onto a card of its own takes them from
// `on.card` for that part, as the card is inside it.
export function useTheme() {
  const layer = useContext(LayerContext);
  const preference = useThemePreference((s) => s.preference);
  const system = useColorScheme();
  const scheme: "dark" | "light" = preference === "system" ? (system === "light" ? "light" : "dark") : preference;
  return { scheme, layer, colors: layers[scheme][layer], on: layers[scheme], shadows: shadows[scheme], fonts, radii };
}
