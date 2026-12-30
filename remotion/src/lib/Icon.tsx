import type { CSSProperties } from "react";
import lucide from "../data/lucide.json";

const table = lucide as Record<string, string>;

export interface IconProps {
	name: string;
	size?: number | string;
	color?: string;
	stroke?: number;
	/** 0 to 1: how much of the outline is drawn, for icons that draw themselves in. */
	draw?: number;
	fill?: string;
	style?: CSSProperties;
}

/** A Lucide icon, from the same table Obsidian draws its own with. */
export const Icon = ({ name, size = "1em", color = "currentColor", stroke = 2, draw = 1, fill = "none", style }: IconProps) => {
	const body = table[name];
	if (body === undefined) throw new Error(`No Lucide icon called ${name}`);
	if (draw <= 0.001) return <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: "none", ...style }} />;
	return (
		<svg
			width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
			style={{ flex: "none", overflow: "visible", ...(draw < 1 ? { strokeDasharray: 1, strokeDashoffset: 1 - draw } : {}), ...style }}
			dangerouslySetInnerHTML={{ __html: draw < 1 ? body.replace(/<(\w+) /g, '<$1 pathLength="1" ') : body }}
		/>
	);
};
