/** Colours and type used outside the Obsidian windows. */
export const film = {
	bg: "#f8f7fc",
	ink: "#1f1b2e",
	muted: "#8a83a0",
	accent: "#7852ee",
	accentButton: "#8869f1",
} as const;

export const FONT = "Inter Variable";
export const MONO = "JetBrains Mono";

/** Obsidian's own light and dark theme values (1.15.1). */
export interface ObsidianTheme {
	mode: "light" | "dark";
	bg: string; secondary: string; alt: string;
	border: string; borderHover: string; borderFocus: string;
	text: string; muted: string; faint: string;
	hover: string; base25: string; base60: string;
	accent: string; link: string; interactive: string;
	highlight: string; selection: string; code: string;
	inputShadow: string; popover: string;
}

export const light: ObsidianTheme = {
	mode: "light",
	bg: "#ffffff", secondary: "#f6f6f6", alt: "#fafafa",
	border: "#e4e4e4", borderHover: "#dadada", borderFocus: "#bdbdbd",
	text: "#222222", muted: "#5c5c5c", faint: "#ababab",
	hover: "rgba(0,0,0,.067)", base25: "#efefef", base60: "#707070",
	accent: "#8869f1", link: "#7852ee", interactive: "#ffffff",
	highlight: "rgba(224,172,0,.3)", selection: "rgba(136,105,241,.22)", code: "#fafafa",
	inputShadow: "inset 0 0 0 1px rgba(0,0,0,.12), 0 1px 2px rgba(0,0,0,.065)",
	popover: "0 1.8px 7.3px rgba(0,0,0,.071), 0 6.3px 24.7px rgba(0,0,0,.112), 0 15px 30px rgba(0,0,0,.1)",
};

export const dark: ObsidianTheme = {
	mode: "dark",
	bg: "#1c1c1c", secondary: "#232323", alt: "#282828",
	border: "#333333", borderHover: "#3f3f3f", borderFocus: "#555555",
	text: "#dadada", muted: "#b3b3b3", faint: "#666666",
	hover: "rgba(255,255,255,.067)", base25: "#2e2e2e", base60: "#999999",
	accent: "#8869f1", link: "#a28bf5", interactive: "#333333",
	highlight: "rgba(224,222,113,.3)", selection: "rgba(136,105,241,.33)", code: "#282828",
	inputShadow: "inset 0 .5px .5px .5px rgba(255,255,255,.09), 0 2px 4px rgba(0,0,0,.15)",
	popover: "0 1px 2px rgba(0,0,0,.121), 0 3.4px 6.7px rgba(0,0,0,.179), 0 15px 30px rgba(0,0,0,.3)",
};

/** Callout colours: Obsidian's seven, then the plugin's nine presets. */
export const colors = {
	blue: "#086ddd", cyan: "#00bfbc", green: "#08b94e", orange: "#ec7500", red: "#e93147", purple: "#7852ee", gray: "#9e9e9e",
	coral: "#ff5722", yellow: "#e0ac00", teal: "#00bfa5", sky: "#039be5", indigo: "#3949ab", grape: "#9c27b0", plum: "#6a1b9a",
	pink: "#e91e63", brown: "#795548",
} as const;

/** The same seven as Obsidian draws them in dark mode. */
export const darkColors = {
	blue: "#027aff", cyan: "#53dfdd", green: "#44cf6e", orange: "#e9973f", red: "#fb464c", purple: "#a882ff", gray: "#9e9e9e",
} as const;

/** `#rrggbb` with an alpha from 0 to 1. */
export const tint = (hex: string, alpha: number) => {
	const n = parseInt(hex.slice(1), 16);
	return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
};

/** Mix two `#rrggbb` colours, t from 0 (a) to 1 (b). */
export const mix = (a: string, b: string, t: number) => {
	const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
	const ch = (s: number) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t);
	return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};
