// Bookmark's design tokens (design system: claude.ai/artifact/GGo9txbjNoLtEWFUMcUnr8): colours, type, space and
// depth. Colours are HSL channel triples like apps/web/app/globals.css. The web reads them from its CSS; the mobile
// app imports them from here. scripts/test/tokens.test.ts in apps/web fails if the two drift apart.

// Four layers, each one nearer the reader and lit from above: `well` is sunk into the page (tab tracks, progress
// bars), `background` is the page, `card` sits on it, `float` hangs over it (menus, modals, toasts). `card-up` is a
// card you're pointing at, and the chosen tab standing out of its track.
export type ThemeTokens = {
  well: string;
  background: string;
  foreground: string;
  card: string;
  "card-foreground": string;
  "card-up": string;
  float: string;
  primary: string;
  "primary-foreground": string;
  secondary: string;
  "secondary-foreground": string;
  muted: string;
  "muted-foreground": string;
  accent: string;
  "accent-foreground": string;
  destructive: string;
  "destructive-foreground": string;
  danger: string;
  "brand-text": string;
  border: string;
  input: string;
  ring: string;
};

export const light: ThemeTokens = {
  well: "0 0% 92.2%",
  background: "0 0% 96.1%",
  foreground: "0 0% 3.9%",
  card: "0 0% 100%",
  "card-foreground": "0 0% 3.9%",
  "card-up": "0 0% 100%",
  float: "0 0% 100%",
  primary: "0 69.4% 51.4%",
  "primary-foreground": "0 0% 100%",
  secondary: "0 0% 92.5%",
  "secondary-foreground": "0 0% 3.9%",
  muted: "0 0% 92.5%",
  "muted-foreground": "0 0% 39%",
  accent: "0 0% 92.5%",
  "accent-foreground": "0 0% 3.9%",
  destructive: "0 73.7% 41.8%",
  "destructive-foreground": "0 0% 100%",
  danger: "0 73.7% 41.8%",
  "brand-text": "0 66.7% 46.1%",
  border: "0 0% 87.8%",
  input: "0 0% 54.1%",
  ring: "0 0% 32.2%",
};

export const dark: ThemeTokens = {
  well: "215 30% 7.8%",
  background: "214 25.9% 10.6%",
  foreground: "218 25.6% 91.6%",
  card: "215.5 26.2% 16.5%",
  "card-foreground": "218 25.6% 91.6%",
  "card-up": "216.4 26.9% 20.4%",
  float: "216.4 25% 22%",
  primary: "2 58.9% 51.4%",
  "primary-foreground": "0 0% 100%",
  secondary: "217 22.3% 20.2%",
  "secondary-foreground": "218 25.6% 91.6%",
  muted: "217 22.3% 20.2%",
  "muted-foreground": "216 16.1% 65.9%",
  accent: "217 22.3% 20.2%",
  "accent-foreground": "218 25.6% 91.6%",
  destructive: "0 73.7% 41.8%",
  "destructive-foreground": "0 0% 100%",
  danger: "2 90.7% 73%",
  "brand-text": "3 83.6% 73.7%",
  border: "217 22.3% 20.2%",
  input: "218 12.3% 47.8%",
  ring: "217 22% 83.9%",
};

// What changes on a layer, so a divider or a hover there still shows: in the dark each layer is lighter than the one
// under it, and the page's greys would be the same colour as the card they're on. In light, both are white and the
// page's greys show on them. The web sets these on .raised and .floating; the app takes them from useTheme's `on`.
export const onLayer: Record<"light" | "dark", Record<"card" | "float", Partial<ThemeTokens>>> = {
  light: { card: {}, float: {} },
  dark: {
    card: {
      secondary: "216.4 23% 23.9%",
      muted: "216.4 23% 23.9%",
      accent: "216.4 23% 23.9%",
      border: "216.4 23% 23.9%",
    },
    float: {
      well: "216 28% 14.1%",
      card: "215.6 24.2% 25.9%",
      "card-up": "216 23% 30%",
      secondary: "215.6 21.9% 28.6%",
      muted: "215.6 21.9% 28.6%",
      "muted-foreground": "216 16.1% 72%",
      accent: "215.6 21.9% 28.6%",
      border: "215.6 21.9% 28.6%",
      input: "218 12.3% 54%",
      danger: "5 92% 78%",
    },
  },
};

// The shadow that goes with each layer (`up` is a card under the pointer), the one under a filled button, and the ones
// books stand on. `book` is a cover in a row or a list, `book-lg` the one large cover on a screen. CSS box-shadow
// strings, which React Native reads as they are.
export type ShadowTokens = { well: string; card: string; up: string; float: string; button: string; book: string; "book-lg": string };

export const shadows: { light: ShadowTokens; dark: ShadowTokens } = {
  light: {
    well: "inset 0 1px 2px rgba(10, 10, 10, 0.12)",
    card: "0 0 0 1px rgba(10, 10, 10, 0.04), 0 1px 2px rgba(10, 10, 10, 0.06), 0 8px 24px -8px rgba(10, 10, 10, 0.12)",
    up: "0 0 0 1px rgba(10, 10, 10, 0.04), 0 2px 4px rgba(10, 10, 10, 0.06), 0 16px 32px -8px rgba(10, 10, 10, 0.2)",
    float: "0 0 0 1px rgba(10, 10, 10, 0.04), 0 4px 8px rgba(10, 10, 10, 0.06), 0 24px 64px -8px rgba(10, 10, 10, 0.28)",
    button: "0 1px 2px rgba(10, 10, 10, 0.2), 0 8px 16px -8px rgba(10, 10, 10, 0.4)",
    book: "0 1px 2px rgba(10, 10, 10, 0.3), 0 8px 16px -4px rgba(10, 10, 10, 0.35)",
    "book-lg": "0 2px 4px rgba(10, 10, 10, 0.25), 0 24px 40px -8px rgba(10, 10, 10, 0.45)",
  },
  dark: {
    well: "inset 0 1px 3px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(0, 0, 0, 0.2)",
    card: "inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 1px 2px rgba(5, 8, 12, 0.4), 0 8px 24px -8px rgba(5, 8, 12, 0.55)",
    up: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 2px 4px rgba(5, 8, 12, 0.4), 0 16px 32px -8px rgba(5, 8, 12, 0.7)",
    float: "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 8px rgba(5, 8, 12, 0.4), 0 24px 64px -8px rgba(5, 8, 12, 0.85)",
    button: "inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 2px rgba(5, 8, 12, 0.4), 0 8px 16px -8px rgba(5, 8, 12, 0.6)",
    book: "0 1px 2px rgba(5, 8, 12, 0.6), 0 8px 16px -4px rgba(5, 8, 12, 0.65)",
    "book-lg": "0 2px 4px rgba(5, 8, 12, 0.55), 0 24px 40px -8px rgba(5, 8, 12, 0.8)",
  },
};

// Seven type steps, in px. Every line height is a multiple of 4, so blocks of text keep to the grid. `wide` is the
// size from 640px up on the website; the app stays on the phone size. `tracking` is in ems.
//
//   hero     the one big moment, on a few screens only    web .display-hero    app hero
//   title    the name of the page                         web .page-title      app display
//   section  the heading of each part of it               web .section-title   app section
//   lead     what a card is about: a book, a circle       web .lead            app lead
//   body     reading: reviews, descriptions               web text-base        app body
//   ui       buttons, fields, rows                        web text-sm          app label, muted
//   caption  dates and counts                             web text-xs          app small
//
// Literata for the first four, Inter for the rest.
export type TypeStep = { size: number; line: number; tracking?: number; wide?: { size: number; line: number } };

export const typeScale = {
  hero: { size: 40, line: 48, tracking: -0.02, wide: { size: 56, line: 64 } },
  title: { size: 32, line: 40, tracking: -0.015, wide: { size: 40, line: 48 } },
  section: { size: 24, line: 32, tracking: -0.01, wide: { size: 28, line: 36 } },
  lead: { size: 20, line: 28, tracking: -0.005 },
  body: { size: 16, line: 24 },
  ui: { size: 14, line: 20 },
  caption: { size: 12, line: 16 },
} as const satisfies Record<string, TypeStep>;

// Space goes up in 8s: 8, 16, 24, 32, 48, 64. 4 and 12 are half steps, for the inside of a control.
export const onGrid = (px: number) => px % 8 === 0 || Math.abs(px) === 4 || Math.abs(px) === 12;

// One red per role: `brand` is the mark (logo, your progress, stars) and never sits under white text,
// `fill` is buttons (white text passes 4.5:1 on it), `text` is red words and links (per theme, above).
export const brand = {
  DEFAULT: "#F13C3C",
  fill: "#D92D2D",
  "fill-hover": "#C42727",
} as const;

// The staged screens before sign-up in the app (welcome, pick a book, your place): the rose ground, the ink that's
// written on it, and a book's page edges. They look the same in light and dark.
export const stage = {
  rose: "#F9C6C6",
  roseMuted: "#633039",
  ink: "#141A22",
  paper: "#FFFFFF",
  pageEdge: "#F3EADB",
  pageLine: "#D8CBB4",
} as const;

// Base corner radius in px (--radius: 0.5rem); md and sm are 2px and 4px less.
export const radius = 8;

export const hsl = (channels: string) => `hsl(${channels.split(" ").join(", ")})`;

// "0 69.4% 51.4%" as "#d92d2d", for platforms that want plain hex (React Native).
export function hex(channels: string): string {
  const [h, s, l] = channels.split(" ").map((part) => parseFloat(part));
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}
