/**
 * The plugin's three callouts, measured from the pictures the plugin draws of
 * itself (docs/assets/ui-light-SVG/create-editor.svg). Sizes are for Obsidian's 16px text;
 * put them inside a Camera to make them bigger.
 */
import type { CSSProperties, ReactNode } from "react";
import { tint } from "../theme";
import type { CalloutType } from "./cast";
import { Icon } from "./Icon";
import { clamp, lerp } from "./motion";

/** Obsidian's heading sizes, as multiples of the text size. */
export const HEADING = {
	1: { size: 1.618, weight: 700, spacing: -0.015, line: 1.2 },
	2: { size: 1.462, weight: 680, spacing: -0.011, line: 1.2 },
	3: { size: 1.318, weight: 660, spacing: -0.008, line: 1.3 },
	4: { size: 1.188, weight: 640, spacing: -0.005, line: 1.4 },
	5: { size: 1.076, weight: 620, spacing: -0.002, line: 1.5 },
	6: { size: 1, weight: 600, spacing: 0, line: 1.5 },
} as const;
export type Level = keyof typeof HEADING;

export const headingStyle = (level: Level): CSSProperties => {
	const h = HEADING[level];
	return { fontSize: `${h.size}em`, fontWeight: h.weight, letterSpacing: `${h.spacing}em`, lineHeight: h.line };
};

/** The background of a callout: flat, or a gradient when the type has a second colour. */
export const calloutFill = (type: CalloutType, base: number, p = 1) => {
	const a = (type.intensity ?? base) * p;
	return type.to ? `linear-gradient(90deg, ${tint(type.color, a * 1.6)}, ${tint(type.to, a * 1.6)})` : tint(type.color, a);
};

/** How the plugin brings a callout in: the token fades and grows from 92%. */
const arrive = (p: number): CSSProperties => (p >= 1 ? {} : { opacity: clamp(p), scale: lerp(0.86, 1, p) });

interface Look {
	type: CalloutType;
	/** 0 to 1, how far it has come in. A spring may pass 1. */
	p?: number;
	radius?: number;
	style?: CSSProperties;
}

/** `# [!type] Title`: one line, a full-width bar. `fold`: the arrow the plugin puts behind every heading, as far off, as large and as pale as in its own style sheet. */
export const HeadingBar = ({ type, children, level = 2, p = 1, radius = 4, iconP = p, fold, style }: Look & { children?: ReactNode; level?: Level; iconP?: number; fold?: "open" | "closed" }) => {
	const h = HEADING[level];
	return (
		<div style={{ ...headingStyle(level), color: type.color, background: calloutFill(type, 0.12, clamp(p)), borderRadius: radius, padding: `0 .45em 0 ${10 / (h.size * 16)}em`, minHeight: "1.7587em", display: "flex", alignItems: "center", gap: ".22em", boxSizing: "border-box", ...style }}>
			<span style={{ display: "flex", position: "relative", top: "-.03em", transformOrigin: "50% 50%", ...arrive(iconP) }}><Icon name={type.icon} /></span>
			<span style={{ minWidth: 0 }}>{children ?? type.label}</span>
			{fold && <Icon name="chevron-down" size=".85em" style={{ marginLeft: ".18em", opacity: 0.65, rotate: fold === "closed" ? "-90deg" : undefined }} />}
		</div>
	);
};

/** `[!type]{text}`: a pill inside a sentence. */
export const Pill = ({ type, children, p = 1, radius = 16, style }: Look & { children?: ReactNode }) => (
	<span style={{ display: "inline-block", whiteSpace: "nowrap", fontSize: ".9em", fontWeight: 500, lineHeight: 1.4, letterSpacing: 0, padding: ".05em .5em", borderRadius: radius, background: calloutFill(type, 0.12), color: type.color, transformOrigin: "50% 60%", ...arrive(p), ...style }}>
		<Icon name={type.icon} style={{ verticalAlign: "middle", position: "relative", top: "-.07em", marginRight: children === null ? 0 : ".3em" }} />
		{children ?? (children === null ? null : type.label)}
	</span>
);

/** `> [!type] Title`: a box with a title and a body. */
export const Block = ({ type, title, children, p = 1, radius = 4, fold, bodyP = 1, iconP = p, intensity = 0.1, style }: Look & { title?: ReactNode; children?: ReactNode; fold?: "open" | "closed"; bodyP?: number; iconP?: number; intensity?: number }) => (
	<div style={{ background: calloutFill(type, intensity, clamp(p)), borderRadius: radius, padding: "12px 12px 12px 24px", boxSizing: "border-box", overflow: "hidden", fontSize: 16, lineHeight: 1.5, ...style }}>
		<div style={{ display: "flex", gap: 6.4, lineHeight: 1.3, fontWeight: 600, color: type.color, alignItems: "flex-start" }}>
			<span style={{ display: "flex", height: "1.3em", alignItems: "center", ...arrive(iconP) }}><Icon name={type.icon} size={16} /></span>
			<span>{title ?? type.label}</span>
			{fold && <span style={{ display: "flex", height: "1.3em", alignItems: "center" }}><Icon name="chevron-down" size={16} style={{ rotate: fold === "closed" ? "-90deg" : undefined }} /></span>}
		</div>
		{children !== undefined && children !== null && <div style={{ opacity: bodyP, color: "var(--text)" }}>{children}</div>}
	</div>
);

/** A paragraph inside a Block, with Obsidian's margins. */
export const P = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <p style={{ margin: "16px 0", ...style }}>{children}</p>;
