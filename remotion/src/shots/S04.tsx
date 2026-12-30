import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Window } from "../film/Window";
import outlines from "../data/name.json";
import { clamp, ease, lerp, pop, ramp, seeded } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { scene } from "../obsidian/library";
import type { Patch } from "../obsidian/Obsidian";
import { blink } from "../obsidian/Take";
import { film, mix, tint } from "../theme";
import { BRISTLES_D, HANDLE_D, STRIPE_D } from "../vendor/mascot/mascotFace";
import { FLAT } from "./S01";
import { arriving, BRUSH, EDGE, Presser, SHEET, VIEW } from "./S03";

/**
 * S04. "That's why we made Callout Studio." The brush looks at the four equal boxes, draws back, screws up its eyes and
 * presses the middle of the page like a stamp. The impact runs outwards, and every box it reaches jumps into its own colour
 * and its own icon. The brush sees it and jumps for joy. The boxes leave, and the brush leaps straight into the square of
 * the logo: on the way its face goes back into the stripe, and it lands as the plugin's plain icon. At the same time the
 * name is typed beside it, at the pace of typing.
 */
const HIT = 32, LEAVE = 54;
/** The brush: it draws back, jumps for joy twice, and leaps into the square of the logo. */
const AIM = 11, JOY = 37, AGAIN = 52, GO = 61, LANDS = 86;
export const stills = { impact: HIT + 9, colours: 52, leap: 74, typing: 102, lockup: 180 };

/** What the middle of a box is away from the point the brush presses, and so when the impact reaches it. */
const ROWS = [175.9, 244.7, 313.5, 382.3].map((y) => 540 + (y - VIEW.y) * VIEW.zoom), POINT = { x: 960, y: 575 };
const reached = (x: number, y: number) => HIT + Math.hypot(x - POINT.x, y - POINT.y) / 62;
/** From 0 to 1, slow at both ends. */
const glide = (t: number) => t * t * (3 - 2 * t);
/** A spring that rings out: 0, up, a little down, and still. */
const ring = (f: number, at: number) => (f < at ? 0 : Math.sin((f - at) / 3.4) * Math.exp(-(f - at) / 7));

/** The logo: the name, and its badge on whole pixels with the icon in it. S05 starts with it. */
export const LOGO = 162;
export const NAMED = { x: 960 - LOGO * 2.357, size: LOGO, shape: 1 };
export const BADGE = { left: 348, top: 449, size: 182 };
export const ICON = { size: BADGE.size * 0.5966, stroke: 1.65 };
/** The point in the middle of the icon that the caret of S05 folds around. */
export const FOLD = { x: 13.61, y: 10.39 };
const UNIT = ICON.size / 24;
/** The large brush lands as small as the icon, with the middle of its bristles here. */
const SMALL = ICON.size / BRUSH.size, HOME = { x: BADGE.left + BADGE.size / 2 + (6.05 - 12) * UNIT, y: 540 + (17.25 - 12) * UNIT };

/** When each letter of the name is typed: uneven, the way people type, and a breath between the two words. */
const KEYS = (() => {
	const rand = seeded(3);
	let t = 80;
	return [..."Callout Studio"].map((letter, i) => (t += i ? (3.4 + 3 * rand()) * (letter === "S" ? 2 : letter === " " ? 1.4 : 1) : 0));
})();

const Shot: React.FC = () => {
	const f = useCurrentFrame();

	// ---- The press ------------------------------------------------------------------
	// It draws back slowly, comes down hard, and springs up again as if the paper threw it.
	const on = arriving(f), up = ramp(f, AIM, 13, ease.inOut) + 0.25 * ramp(f, 20, 8, ease.inOut), down = ramp(f, 28, HIT - 28, ease.in), since = f - HIT;
	const hop = (at: number, long: number) => { const p = clamp((f - at) / long); return 4 * p * (1 - p); }, land = (at: number) => Math.exp(-(((f - at) / 3) ** 2));
	const first = hop(JOY, AGAIN - JOY), second = hop(AGAIN, 11), leap = clamp((f - GO) / (LANDS - GO)), off = glide(leap);
	const press = since < 0 ? 0 : Math.exp(-since / 5) * Math.cos(since / 3.2), rest = lerp(lerp(on.y - 84 * up, POINT.y + 10, down), 498, ramp(f, JOY - 3, 14, ease.inOut));
	const brush = {
		x: lerp(on.x + 16 * second, HOME.x, off), y: lerp(rest - 96 * first - 44 * second, HOME.y, off) - 190 * Math.sin(Math.PI * off),
		turn: lerp(on.turn - 15 * up * (1 - down) + 9 * first - 9 * second, 0, glide(clamp(leap / 0.85))) - 14 * Math.sin(Math.PI * off),
		squash: 0.34 * press - 0.07 * up * (1 - down) - 0.1 * Math.sin(Math.PI * down) - 0.07 * first + 0.13 * land(AGAIN) + 0.12 * land(GO + 2) + 0.16 * ring(f, LANDS),
		scale: SMALL ** glide(clamp(leap / 0.95)), fill: mix("#ffffff", "#f7f5ff", glide(clamp((leap - 0.5) / 0.4))), stroke: lerp(1.75, ICON.stroke, off),
		lift: lerp(on.lift + 0.45 * up, 0, down) + 0.7 * first + 0.4 * second + Math.sin(Math.PI * off), shadow: 1 - glide(clamp((leap - 0.6) / 0.4)),
	};
	// The impact: a circle in which every box has its own look, and a thin ring at its edge.
	const wide = 62 * Math.max(0, f - HIT + 1), shake = 7 * ring(f, HIT);

	// ---- The logo -------------------------------------------------------------------
	// The square is there just before the brush, gives under it when it lands, and the name is typed beside it meanwhile.
	const badge = pop(f, GO + 9, { damping: 15, stiffness: 190 }), typed = KEYS.filter((k) => k <= f).length;
	const caretX = NAMED.x + (outlines.name.at[typed][1] / EM + typed * TIGHT[1]) * LOGO;
	const caret = typed ? blink(f, KEYS[typed - 1]) * (1 - ramp(f, KEYS[KEYS.length - 1] + 36, 10, ease.linear)) : ramp(f, LANDS - 10, 6, ease.linear);
	const home = { x: BADGE.left + BADGE.size / 2 + (FOLD.x - 12) * UNIT, y: 540 + (FOLD.y - 12) * UNIT };
	return (
		<Stage>
			{f < LANDS && (
				<div style={{ position: "absolute", inset: 0, transform: `translateY(${shake}px)` }}>
					<Camera {...VIEW} rotate={0.01}><div style={{ position: "absolute", width: SHEET[0], height: SHEET[1], borderRadius: 11, background: "#fff", boxShadow: EDGE, opacity: 1 - ramp(f, LEAVE + 8, 18, ease.soft) }} /></Camera>
					{wide < 1300 && <Boxes f={f} />}
					{f >= HIT && <div style={{ position: "absolute", inset: 0, clipPath: `circle(${wide}px at ${POINT.x}px ${POINT.y}px)` }}><Boxes f={f} own /></div>}
					{f >= HIT && f < HIT + 24 && <div style={{ position: "absolute", left: POINT.x - wide, top: POINT.y - wide, width: wide * 2, height: wide * 2, borderRadius: "50%", boxSizing: "border-box", border: `${lerp(16, 2, clamp((f - HIT) / 20))}px solid ${tint(film.accent, 0.42 * (1 - clamp((f - HIT) / 20)))}` }} />}
				</div>
			)}
			{badge > 0 && <Ground scale={lerp(0.5, 1, badge) - 0.06 * ring(f, LANDS)} opacity={clamp(badge * 1.5)} />}
			{typed > 0 && <Word letters={NAME} {...NAMED} color={(i) => (i < typed ? film.ink : "transparent")} />}
			{f > LANDS - 10 && caret > 0 && <div style={{ position: "absolute", left: caretX + 3, top: 540 - LOGO * 0.46, width: 6, height: LOGO * 0.92, borderRadius: 3, background: film.ink, opacity: caret }} />}
			{/* The brush and the icon are the same drawing the moment it lands, so they change places then, and the icon rings out. */}
			{f < LANDS ? <Presser f={f} {...brush} y={brush.y + shake * 0.4} /> : (
				<div style={{ position: "absolute", inset: 0, transformOrigin: `${HOME.x}px ${HOME.y}px`, transform: `scale(${1 + brush.squash * 0.7}, ${1 - brush.squash})` }}>
					<Folded x={home.x} y={home.y} open={1} turn={45} long={1} wide={ICON.stroke * UNIT} />
				</div>
			)}
		</Stage>
	);
};

/** Where a word begins, its size, and its shape: from a heading of the app (0) to the logo (1). */
interface Look { x: number; size: number; shape: number }
const lettersOf = ({ text, at, glyphs }: { text: string; at: number[][]; glyphs: Record<string, string[]> }) => [...text].map((letter, i) => ({ at: at[i], d: glyphs[letter].map((d) => d.split(/(-?[\d.]+)/)) }));
const NAME = lettersOf(outlines.name), EM = 2048, TIGHT = [-0.015, -0.036];
/** A word drawn from its outlines (scripts/name.swift). A font would put every letter on the nearest quarter of a pixel, and that trembles in a slow movement. */
const Word: React.FC<Look & { letters: typeof NAME; color: (i: number) => string }> = ({ letters, x, size, shape, color }) => {
	const em = size / EM, base = 540 + size * 0.3642;
	return (
		<svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
			{letters.map(({ at, d: [from, to] }, i) => {
				const left = x + lerp(at[0], at[1], shape) * em + i * lerp(TIGHT[0], TIGHT[1], shape) * size;
				return <path key={i} fill={color(i)} d={from.map((part, k) => (k % 2 ? ((k % 4 === 1 ? left : base) + lerp(Number(part), Number(to[k]), shape) * em).toFixed(3) : part)).join("")} />;
			})}
		</svg>
	);
};
export const Title: React.FC<Look & { color?: string }> = ({ color = film.ink, ...look }) => <Word letters={NAME} {...look} color={() => color} />;
/** The square of the logo. It is drawn 16 times as large: a box puts its edges on whole pixels. */
const Ground: React.FC<{ scale: number; opacity: number }> = ({ scale, opacity }) => {
	const n = 16, s = BADGE.size * n, violet = (alpha: number) => tint(film.accent, alpha);
	return (
		<div style={{ position: "absolute", left: BADGE.left, top: BADGE.top, width: BADGE.size, height: BADGE.size, opacity, transform: `scale(${scale})` }}>
			<div style={{
				position: "absolute", left: 0, top: 0, width: s, height: s, transformOrigin: "0 0", transform: `scale(${1 / n})`,
				borderRadius: s * 0.272, background: "linear-gradient(155deg, #ffffff, #efe9ff)",
				boxShadow: `0 0 0 ${s * 0.0085}px ${violet(0.26)}, 0 ${s * 0.05}px ${s * 0.13}px ${violet(0.12)}, 0 ${s * 0.16}px ${s * 0.42}px ${violet(0.2)}`,
			}} />
		</div>
	);
};

/** The caret, which is the brush of the logo folded into a line. Its corners are moved one by one, so its lines keep their width. */
export const Folded: React.FC<{ x: number; y: number; open: number; turn: number; long: number; wide: number; fill?: string }> = ({ x, y, open, turn, long, wide, fill }) => {
	const lines = useMemo(() => [HANDLE_D, BRISTLES_D, STRIPE_D].map((d) => {
		const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.setAttribute("d", d);
		const all = path.getTotalLength();
		return Array.from({ length: 401 }, (_, i) => { const p = path.getPointAtLength((all * i) / 400), a = p.x - FOLD.x, b = p.y - FOLD.y; return [(a + b) * Math.SQRT1_2, (b - a) * Math.SQRT1_2]; });
	}), []);
	const rad = (turn * Math.PI) / 180, c = Math.cos(rad) * UNIT, s = Math.sin(rad) * UNIT;
	const paths = lines.map((line) => `M${line.map(([a, b]) => `${(x + a * open * c - b * long * s).toFixed(3)} ${(y + a * open * s + b * long * c).toFixed(3)}`).join("L")}`);
	return (
		<svg width={1920} height={1080} fill="none" stroke={film.accent} strokeWidth={wide} strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: 0, top: 0 }}>
			{fill && <path d={paths[0] + paths[1]} fill={fill} stroke="none" />}
			{paths.map((d, i) => <path key={i} d={d} />)}
		</svg>
	);
};

/** The four boxes, exactly where S03 left them: all blue, or `own`, each in its own look. When the impact reaches a box it hops, and later the boxes leave to both sides. */
const Boxes: React.FC<{ f: number; own?: boolean }> = ({ f, own }) => {
	const leave = (row: number) => ramp(f, LEAVE + 3 * row, 18, ease.in), bare = f >= LEAVE;
	const patches: Patch[] = [
		...FLAT,
		{ on: ".inline-title, .view-header, .workspace-tab-header-container, .status-bar", style: { opacity: 0 } },
		{ on: ".callout", style: (row) => { const hop = ring(f, reached(POINT.x, ROWS[row])); return { transform: `translate(${(row % 2 ? 1 : -1) * 520 * leave(row)}px, ${-5 * hop}px) scale(${1 + 0.02 * hop}, ${1 - 0.07 * hop})` }; } },
		{ on: ".callout-icon svg", style: (row) => { const at = reached(346, ROWS[row]), t = clamp((f - at) / 26), big = own ? Math.sin(Math.PI * ease.out(t)) : 0; return { transform: `scale(${1 + 0.55 * big}) rotate(${-18 * big}deg)` }; } },
		{ on: ".app-container, .app-container div:not(.callout, .callout *)", style: bare ? { background: "transparent", boxShadow: "none", borderColor: "transparent" } : {} },
	];
	// At the sides of the page they melt away.
	const side = `rgba(0,0,0,${1 - ramp(f, LEAVE, 8, ease.linear)})`, mask = bare ? `linear-gradient(90deg, ${side} 110px, #000 222px, #000 1698px, ${side} 1810px)` : undefined;
	return (
		<div style={{ position: "absolute", inset: 0, maskImage: mask }}>
			{bare && <style>{"ob-body { background: transparent !important }"}</style>}
			<Camera {...VIEW} rotate={0.01}>
				<Window scene={scene(own ? "four-painted" : "four-stock")} size={SHEET} shadow={0} lights={false} className={own ? undefined : "look-stock"} patches={patches} />
			</Camera>
		</div>
	);
};
export const S04: React.FC = () => <Ready><Shot /></Ready>;
