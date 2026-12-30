// Bookmark's colour tokens (design system: claude.ai/artifact/GGo9txbjNoLtEWFUMcUnr8), as HSL channel
// triples like apps/web/app/globals.css. The web reads them from CSS variables; the mobile app imports
// them from here. scripts/test/tokens.test.ts in apps/web fails if the two drift apart.

export type ThemeTokens = {
  background: string;
  foreground: string;
  card: string;
  "card-foreground": string;
  popover: string;
  "popover-foreground": string;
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
  background: "0 0% 100%",
  foreground: "0 0% 3.9%",
  card: "0 0% 100%",
  "card-foreground": "0 0% 3.9%",
  popover: "0 0% 98%",
  "popover-foreground": "0 0% 3.9%",
  primary: "0 69.4% 51.4%",
  "primary-foreground": "0 0% 100%",
  secondary: "0 0% 96.1%",
  "secondary-foreground": "0 0% 3.9%",
  muted: "0 0% 96.1%",
  "muted-foreground": "0 0% 42%",
  accent: "0 0% 96.1%",
  "accent-foreground": "0 0% 3.9%",
  destructive: "0 73.7% 41.8%",
  "destructive-foreground": "0 0% 100%",
  danger: "0 73.7% 41.8%",
  "brand-text": "0 66.7% 46.1%",
  border: "0 0% 89.8%",
  input: "0 0% 54.1%",
  ring: "0 0% 32.2%",
};

export const dark: ThemeTokens = {
  background: "214 25.9% 10.6%",
  foreground: "218 25.6% 91.6%",
  card: "214 25.9% 10.6%",
  "card-foreground": "218 25.6% 91.6%",
  popover: "216 25.6% 15.3%",
  "popover-foreground": "218 25.6% 91.6%",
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
  danger: "0 90.7% 70.8%",
  "brand-text": "3 83.6% 73.7%",
  border: "217 22.3% 20.2%",
  input: "218 12.3% 47.8%",
  ring: "217 22% 83.9%",
};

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
