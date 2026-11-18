/**
 * AERIS design tokens, taken from the web app (app/globals.css, portal.css, landing hero):
 * ink #101d24, teal #70d3c5, deep teal #146f6a, paper #f5f8f7, line #dfe8e6,
 * Questrial for display, Urbanist for body, IBM Plex Mono for eyebrows.
 */
export const color = {
  // dark brand surfaces (landing hero, login, headers)
  night: "#041214",
  abyss: "#071d1f",
  deepSea: "#0d2a2e",
  lagoon: "#123c3d",
  reef: "#175049",
  // brand accents
  teal: "#70d3c5",
  tealSoft: "#8ff0e0",
  tealDeep: "#146f6a",
  tealInk: "#1d645f",
  mint: "#81d9ca",
  // light portal surfaces
  paper: "#f5f8f7",
  card: "#ffffff",
  mist: "#edf5f0",
  wash: "#eaf2ef",
  line: "#dfe8e6",
  lineSoft: "#e8efec",
  // text
  ink: "#101d24",
  inkSoft: "#173037",
  body: "#4c6259",
  muted: "#687873",
  faint: "#8a9894",
  onDark: "#e9f6f2",
  onDarkMuted: "#9fc0b7",
  // states (always paired with a label, never color alone)
  amber: "#d4922f",
  amberBg: "#fbf1e1",
  amberInk: "#8a5a17",
  coral: "#c9503c",
  coralBg: "#fbe9e5",
  coralInk: "#9c3a2a",
  green: "#5faf8c",
  greenBg: "#e6f4ec",
  greenInk: "#2f7a5c",
  sky: "#5aa7c9",
  skyBg: "#e6f1f7",
  skyInk: "#2b6886",
} as const;

export const font = {
  display: "Questrial_400Regular",
  body: "Urbanist_400Regular",
  bodyMedium: "Urbanist_500Medium",
  bodySemi: "Urbanist_600SemiBold",
  bodyBold: "Urbanist_700Bold",
  mono: "IBMPlexMono_400Regular",
  monoMedium: "IBMPlexMono_500Medium",
} as const;

export const radius = { xs: 8, sm: 12, md: 16, lg: 22, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const shadow = {
  card: { shadowColor: "#1b5349", shadowOpacity: 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  lift: { shadowColor: "#0b2b28", shadowOpacity: 0.18, shadowRadius: 28, shadowOffset: { width: 0, height: 14 }, elevation: 8 },
  glow: { shadowColor: "#70d3c5", shadowOpacity: 0.45, shadowRadius: 22, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
} as const;

export const gradient = {
  hero: ["#0d2a2e", "#123c3d", "#175049"] as const,
  night: ["#020809", "#071d1f", "#0b2a2b"] as const,
  tealButton: ["#1d7a72", "#146f6a"] as const,
  paper: ["#f7faf9", "#eef5f2"] as const,
};
