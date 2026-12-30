import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { film } from "../theme";
import { FPS } from "../timing";
import { BrushMascot } from "../vendor/mascot/brushMascot";
import { ANIMATIONS } from "../vendor/mascot/mascotAnimations";
import { BRISTLES_D, HANDLE_D } from "../vendor/mascot/mascotFace";

type Mood = keyof typeof ANIMATIONS | keyof typeof EXTRA;
/** What the brush does from a frame on. */
export type Act =
	| { at: number; play: Mood }
	| { at: number; hold: Mood; still?: boolean }
	| { at: number; release: true }
	/** Where it looks: right and down are positive, about -1 to 1. */
	| { at: number; look: [number, number] | null }
	/** A press at a point of the 24 x 24 icon, let go `for` frames later. */
	| { at: number; poke: [number, number]; for?: number; force?: number };

const wait = (ms: number) => ({ ms });
/** Expressions the film adds to the plugin's own, made of the same parts. */
const EXTRA = {
	/** Breathes in until the cheeks are full, and stays like that. */
	inhale: {
		intro: [{ ms: 160, to: { eyes: "dot", mouth: "oh", fill: 1, y: 0.3, sy: 0.96 }, ease: "out" }],
		body: [{ ms: 620, to: { sy: 1.1, sx: 1.05, y: -0.7, rot: -5, eyes: "big" } }, { ms: 200, to: { mouth: "tiny", fill: 0, blush: 1, eyes: "squint", sx: 1.1, sy: 1.05 }, ease: "outBack" }, wait(260)],
		loop: [{ ms: 90, to: { rot: -3.500 } }, { ms: 90, to: { rot: -5.500 } }],
	},
	/** And out it goes. */
	blow: {
		intro: [{ ms: 90, to: { mouth: "oh", fill: 1, eyes: "squint", blush: 0.4, sy: 0.88, sx: 1.08, rot: 7, x: 0.4 }, ease: "out" }],
		body: [{ ms: 380, to: { blush: 0, sy: 0.94 } }, { ms: 240, to: { eyes: "happy", mouth: "grin", sy: 1, sx: 1, rot: 0, x: 0 }, ease: "outBack" }, wait(400)],
	},
} as const;
Object.assign(ANIMATIONS, EXTRA);

declare global { interface Window { createSvg: unknown } }
if (typeof window !== "undefined") {
	window.createSvg = (tag: string, o: { cls?: string; attr?: Record<string, string> } = {}) => {
		const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
		if (o.cls) el.setAttribute("class", o.cls);
		for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v));
		return el;
	};
}

/**
 * The plugin's brush, drawn by the plugin's own engine. It is played from its
 * first frame up to the current one on every render, so any frame can be drawn
 * by itself. `clock` replaces the shot's frame (to slow it down or freeze it).
 * `fill` is the colour inside its outline. It lies under all the lines: filling the
 * bristles themselves would cover half of the line between them and the handle.
 */
export const Mascot: React.FC<{ acts?: Act[]; size?: number; color?: string; paint?: string; stroke?: number; fill?: string; clock?: number; style?: CSSProperties }> = ({ acts = [], size = 200, color = film.accent, paint = "#ff7eb6", stroke = 2, fill, clock, style }) => {
	const host = useRef<HTMLDivElement>(null);
	const now = useCurrentFrame(), frame = Math.max(0, Math.round(clock ?? now));
	const plan = JSON.stringify(acts);
	useLayoutEffect(() => {
		if (!host.current) return;
		host.current.replaceChildren();
		const m = new BrushMascot(host.current, { manual: true, interactive: false });
		m.svg.setAttribute("stroke-width", String(stroke));
		m.svg.setAttribute("width", "100%"); m.svg.setAttribute("height", "100%");
		if (fill) {
			const inside = document.createElementNS("http://www.w3.org/2000/svg", "path");
			inside.setAttribute("d", HANDLE_D + BRISTLES_D); inside.setAttribute("fill", fill); inside.setAttribute("stroke", "none");
			m.svg.querySelector("g")!.prepend(inside);
		}
		const list = [...(JSON.parse(plan) as Act[])].sort((a, b) => a.at - b.at);
		let held: { release(): void } | null = null;
		const later: { at: number; run: () => void }[] = [];
		for (let f = Math.min(0, list[0]?.at ?? 0); f <= frame; f++) {
			while (list.length && list[0].at <= f) {
				const act = list.shift()!;
				if ("play" in act) m.play(act.play as never);
				else if ("hold" in act) { const before = held; held = m.hold(act.hold as never, act.still ? "still" : "loop"); before?.release(); }
				else if ("release" in act) { held?.release(); held = null; }
				else if ("look" in act) m.lookToward(act.look as never);
				else { const up = m.poke(act.poke, act.force ?? 1); later.push({ at: f + (act.for ?? 8), run: up }); }
			}
			for (const l of later) if (l.at === f) l.run();
			m.advance(1000 / FPS);
		}
		return () => m.destroy();
	}, [plan, frame, stroke, fill]);
	return (
		<>
			<style>{".film-brush .cs-mascot-paint{color:var(--paint)}"}</style>
			<div ref={host} className="film-brush" style={{ width: size, height: size, color, "--paint": paint, ...style } as CSSProperties} />
		</>
	);
};
