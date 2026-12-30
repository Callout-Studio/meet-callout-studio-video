import type { CSSProperties, ReactNode } from "react";

/** The key that was pressed last, and how much of the press is left (1 to 0). */
export interface Press { ch: string; t: number }

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
export const KEYBOARD = 292;
/** The phone's own keyboard, below Obsidian. The key being pressed rises, as on any phone. */
export const Keyboard: React.FC<{ press?: Press; w?: number }> = ({ press, w = 393 }) => {
	const side = 4.5, gap = 6, kw = (w - side * 2 - gap * 9) / 10, kh = 43, line = 54, ch = press?.ch.toLowerCase();
	const key = (label: ReactNode, x: number, y: number, width: number, quiet = false, down = 0) => (
		<div key={`${x}-${y}`} style={{ position: "absolute", left: x, top: y, width, height: kh, borderRadius: 7, background: `color-mix(in srgb, ${quiet ? "#29282f" : "#454450"}, #a99cf0 ${down * 80}%)`, boxShadow: "0 1px 0 rgba(0,0,0,.55)", color: "#f4f2fa", fontSize: quiet ? 15.5 : 23, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: quiet ? 0 : 2, boxSizing: "border-box" }}>{label}</div>
	);
	const at = (r: number, i: number): [number, number] => [side + (r === 1 ? (kw + gap) / 2 : r === 2 ? (kw + gap) * 1.5 : 0) + i * (kw + gap), 9 + r * line];
	const row = ROWS.findIndex((r) => ch && r.includes(ch)), up = row >= 0 && press!.t > 0.04 ? at(row, ROWS[row].indexOf(ch!)) : null;
	return (
		<div style={{ position: "relative", width: w, height: KEYBOARD, background: "linear-gradient(#1b1a20,#141318)", borderTop: "0.5px solid rgba(255,255,255,.09)", fontFamily: "Inter Variable" }}>
			{ROWS.map((r, ri) => [...r].map((c, i) => { const [x, y] = at(ri, i); return key(c, x, y, kw, false, c === ch ? press!.t : 0); }))}
			{key(<svg width={19} height={17} viewBox="0 0 19 17" fill="none" stroke="#f4f2fa" strokeWidth={1.5} strokeLinejoin="round"><path d="M9.500 1.500 17 9h-4v6H6V9H2z" /></svg>, side, 9 + 2 * line, kw * 1.32, true)}
			{key(<svg width={23} height={17} viewBox="0 0 23 17" fill="none" stroke="#f4f2fa" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round"><path d="M7.500 1.500H20a1.500 1.500 0 0 1 1.500 1.500v11a1.500 1.500 0 0 1-1.500 1.500H7.500L1.500 8.500zM11.500 5.500l6 6M17.500 5.500l-6 6" /></svg>, w - side - kw * 1.32, 9 + 2 * line, kw * 1.32, true, press?.ch === "<Backspace>" ? press.t : 0)}
			{key("123", side, 9 + 3 * line, kw * 2.4, true)}
			{key("space", side + kw * 2.4 + gap, 9 + 3 * line, w - side * 2 - kw * 4.8 - gap * 2, false, press?.ch === " " ? press.t * 0.6 : 0)}
			{key("return", w - side - kw * 2.4, 9 + 3 * line, kw * 2.4, true, press?.ch === "\n" ? press.t : 0)}
			{up && (
				<div style={{ position: "absolute", left: up[0] - kw * 0.28, top: up[1] - 50, width: kw * 1.56, height: 50 + kh, opacity: Math.min(1, press!.t * 2.2) }}>
					<svg width="100%" height="100%" viewBox="0 0 52 93" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 2px 6px rgba(0,0,0,.5))" }}><path d="M9 0h34a9 9 0 0 1 9 9v26c0 9-9.500 8-9.500 17v34a7 7 0 0 1-7 7h-19a7 7 0 0 1-7-7V52C9.500 43 0 44 0 35V9a9 9 0 0 1 9-9Z" fill="#6f6b86" /></svg>
					<div style={{ position: "absolute", left: 0, right: 0, top: 3, textAlign: "center", fontSize: 34, color: "#fff" }}>{/[A-Z]/.test(press!.ch) ? press!.ch : ch}</div>
				</div>
			)}
			<div style={{ position: "absolute", left: "50%", bottom: 8, width: 136, marginLeft: -68, height: 5, borderRadius: 3, background: "#f4f2fa" }} />
		</div>
	);
};

/** A phone around Obsidian's own phone layout (393 x 852). No brand; the clock says what the voice says. */
export const Phone: React.FC<{ children: ReactNode; time?: string; w?: number; h?: number; ink?: string; shadow?: number; /** 0 to 1: how much the screen lights up a dark room. */ glow?: number; style?: CSSProperties }> = ({ children, time = "2:07", w = 393, h = 852, ink = "#f4f2fa", shadow = 1, glow = 0, style }) => {
	const edge = 11;
	return (
		<div style={{ position: "relative", width: w + edge * 2, height: h + edge * 2, borderRadius: 62, background: "linear-gradient(135deg,#45424f,#1d1b24 22%,#121118 60%,#3a3744)", boxShadow: `0 0 0 .8px rgba(10,8,18,.9), 0 ${24 * shadow}px ${60 * shadow}px rgba(31,27,46,.2), 0 ${60 * shadow}px ${130 * shadow}px rgba(31,27,46,.2)${glow > 0 ? `, 0 0 90px rgba(168,140,255,${0.42 * glow}), 0 0 260px rgba(150,120,255,${0.34 * glow})` : ""}`, ...style }}>
			<div style={{ position: "absolute", inset: 2.5, borderRadius: 60, background: "#050507" }} />
			<div style={{ position: "absolute", left: edge, top: edge, width: w, height: h, borderRadius: 52, overflow: "hidden", isolation: "isolate", background: "#000" }}>
				{children}
				<div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 54, color: ink, fontFamily: "Inter Variable" }}>
					<span style={{ position: "absolute", left: 50, top: 18, fontSize: 17, fontWeight: 620, letterSpacing: "-.01em" }}>{time}</span>
					<svg style={{ position: "absolute", right: 30, top: 21 }} width={76} height={14} viewBox="0 0 76 14" fill={ink}>
						{[4, 6.5, 9.2, 12].map((bar, i) => <rect key={i} x={i * 5} y={13 - bar} width={3.2} height={bar} rx={1} />)}
						<path d="M34 3.2c2.500 0 4.800 1 6.500 2.600l1.300-1.400A11.200 11.200 0 0 0 34 1.200c-3 0-5.800 1.200-7.800 3.200l1.300 1.400A9.300 9.300 0 0 1 34 3.200Zm0 4.300c1.300 0 2.500.5 3.500 1.400l1.300-1.400A7 7 0 0 0 34 5.600a7 7 0 0 0-4.800 1.900l1.300 1.400c1-.9 2.200-1.400 3.500-1.400Zm2 3L34 12.700l-2-2.200a2.900 2.900 0 0 1 4 0Z" />
						<rect x={49.500} y={1.500} width={22} height={11} rx={3.400} fill="none" stroke={ink} strokeOpacity={0.45} /><rect x={51.200} y={3.200} width={8.500} height={7.600} rx={1.900} /><path d="M73.300 5.200v3.600c.8-.3 1.300-1 1.300-1.800s-.5-1.500-1.300-1.800Z" fillOpacity={0.45} />
					</svg>
				</div>
			</div>
		</div>
	);
};
