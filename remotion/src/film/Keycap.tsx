import type { CSSProperties, ReactNode } from "react";

/** A key of a keyboard. `press` from 0 to 1 pushes it into the desk. */
export const Keycap: React.FC<{ children: ReactNode; size?: number; wide?: number; press?: number; color?: string; note?: string; style?: CSSProperties }> = ({ children, size = 150, wide = 1, press = 0, color = "#1f1b2e", note, style }) => {
	const depth = size * 0.115, sink = depth * 0.82 * press, r = size * 0.2;
	return (
		<div style={{ position: "relative", width: size * wide, height: size + depth, fontFamily: "Inter Variable", ...style }}>
			<div style={{ position: "absolute", left: 0, right: 0, top: depth, height: size, borderRadius: r, background: "linear-gradient(#d3cee3,#bdb7d2)", boxShadow: `0 ${size * (0.1 - 0.05 * press)}px ${size * (0.24 - 0.1 * press)}px rgba(31,27,46,${0.24 - 0.06 * press})` }} />
			<div style={{ position: "absolute", left: 0, right: 0, top: sink, height: size, borderRadius: r, background: "linear-gradient(#ffffff,#f3f1f9)", boxShadow: `inset 0 0 0 ${size * 0.009}px rgba(31,27,46,.12), inset 0 ${size * 0.02}px 0 #fff`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.46, fontWeight: 550, letterSpacing: "-.02em", color }}>
				{children}
				{note && <span style={{ position: "absolute", right: size * 0.13, bottom: size * 0.09, fontSize: size * 0.13, fontWeight: 500, color: "#8a83a0", letterSpacing: 0 }}>{note}</span>}
			</div>
		</div>
	);
};
