import type { CSSProperties, ReactNode } from "react";
import { film } from "../theme";
import { Mascot, type Act } from "./Mascot";

/** The rounded square of the plugin's logo (proportions of assets/readme/00-banner.svg, in the film's light colours). */
export const Badge: React.FC<{ size?: number; acts?: Act[]; clock?: number; /** 0 to 1: the square itself; at 0 only the brush is left. */ frame?: number; children?: ReactNode; style?: CSSProperties }> = ({ size = 200, acts, clock, frame = 1, children, style }) => (
	<div style={{ position: "relative", width: size, height: size, ...style }}>
		<div style={{ position: "absolute", inset: 0, borderRadius: size * 0.272, background: "linear-gradient(155deg,#ffffff,#efe9ff)", boxShadow: `0 0 0 ${size * 0.0085}px rgba(120,82,238,.26), 0 ${size * 0.05}px ${size * 0.13}px rgba(120,82,238,.12), 0 ${size * 0.16}px ${size * 0.42}px rgba(120,82,238,.20)`, opacity: frame, transform: `scale(${0.82 + 0.18 * frame})` }} />
		<div style={{ position: "absolute", left: size * 0.2017, top: size * 0.2017 }}>{children ?? <Mascot size={size * 0.5966} stroke={1.65} acts={acts} clock={clock} />}</div>
	</div>
);

/** The name, set the way the plugin's banner sets it. */
export const Name: React.FC<{ size?: number; children?: ReactNode; style?: CSSProperties }> = ({ size = 120, children = "Callout Studio", style }) => (
	<div style={{ fontFamily: "Inter Variable", fontSize: size, fontWeight: 750, letterSpacing: "-.036em", lineHeight: 1.1, color: film.ink, whiteSpace: "nowrap", ...style }}>{children}</div>
);

/** `row`: badge and name side by side. Otherwise the banner's own order: badge, name, slogan. */
export const Lockup: React.FC<{ size?: number; row?: boolean; slogan?: ReactNode; acts?: Act[]; clock?: number; style?: CSSProperties }> = ({ size = 120, row = false, slogan, acts, clock, style }) => (
	<div style={{ display: "flex", flexDirection: row ? "row" : "column", alignItems: "center", gap: row ? size * 0.3 : size * 0.26, ...style }}>
		<Badge size={size * (row ? 1.12 : 1.36)} acts={acts} clock={clock} />
		<Name size={size} />
		{slogan && <div style={{ fontFamily: "Inter Variable", fontSize: size * 0.3337, fontWeight: 430, color: film.muted, letterSpacing: "-.01em", marginTop: size * -0.02 }}>{slogan}</div>}
	</div>
);
