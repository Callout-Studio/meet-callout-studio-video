import type { CSSProperties } from "react";

// Lucide "mouse-pointer-2" and "pointer" (ISC licence).
const ARROW = "M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z";
const HAND = "M22 14a8 8 0 0 1-8 8M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1M10 9.500V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.86-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15";
const HAND_FILL = "M6 14V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.86-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15z";

/**
 * The film's mouse: white with a near-black outline. (x, y) is the very point it
 * clicks with. `press` from 0 to 1 pushes it down.
 */
export const Cursor: React.FC<{ x: number; y: number; size?: number; kind?: "arrow" | "hand"; press?: number; opacity?: number; tilt?: number; style?: CSSProperties }> = ({ x, y, size = 68, kind = "arrow", press = 0, opacity = 1, tilt = 0, style }) => {
	const hand = kind === "hand", tip = hand ? [8, 2] : [4.2, 4.2], u = size / 24, k = 1 - press * 0.12;
	return (
		<svg className="film-cursor" width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round"
			style={{ position: "absolute", left: x - tip[0] * u, top: y - tip[1] * u, overflow: "visible", opacity, transformOrigin: `${tip[0] * u}px ${tip[1] * u}px`, transform: `rotate(${tilt}deg) scale(${k})`, filter: `drop-shadow(0 ${size * 0.05}px ${size * 0.07}px rgba(31,27,46,.28))`, ...style }}>
			{hand
				? <><path d={HAND_FILL} fill="#fff" stroke="#fff" strokeWidth={3.800} /><path d={HAND_FILL} fill="#fff" stroke="none" /><path d={HAND} stroke="#1f1b2e" strokeWidth={1.900} /></>
				: <><path d={ARROW} fill="#1f1b2e" stroke="#fff" strokeWidth={4.200} /><path d={ARROW} fill="#fff" stroke="#1f1b2e" strokeWidth={1.900} /></>}
		</svg>
	);
};
