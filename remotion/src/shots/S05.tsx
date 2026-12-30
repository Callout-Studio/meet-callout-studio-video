import { useMemo, type CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Badge } from "../film/Logo";
import { Window } from "../film/Window";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene } from "../obsidian/library";
import { Obsidian } from "../obsidian/Obsidian";
import { blink } from "../obsidian/Take";
import { film, mix } from "../theme";
import { beat, SHOTS } from "../timing";
import { BADGE, FOLD, Folded, ICON, LOGO, NAMED, Title } from "./S04";
import { Making, RUSH, rushed } from "./S06";

/**
 * S05. "Design a callout once, and use it anywhere." The brush draws a folder where the logo was, the
 * name becomes "Launch plan", violet spreads behind them: a callout. From then on it is nailed to the
 * frame and takes the shape of a block, of a heading and of a word in a sentence, while the page rushes
 * past behind it. At last the page rushes on once more, with the sentence: only the caret behind it
 * stays, and what comes up from below is the window New callout, which brakes with its empty name
 * field under the caret. The cut to S06 lies in the middle of that rush.
 */
export const stills = { block: 232, rush: beat(6.3), pill: 400, leave: 462 };

/** The title's place in the frame while the page moves, and its size. */
const X = 522, Y = 470, SIZE = 68;
/** The three titles in the note: left end and middle, font, how far left the icon begins (in em); how wide the window is there; and by how many pixels of the frame the app rounds text and icon away from that. */
const FORMS = [
	{ x: 78.4, y: 224.8, font: 16, weight: 600, track: 0, icon: 22.4 / 16, wide: 400, tx: 0.2, ty: 0.3, ix: -0.4, iy: 1 },
	{ x: 70.5, y: 404, font: 23.392, weight: 680, track: -0.011, icon: 28.5 / 23.392, wide: 526, tx: -0.1, ty: 1.3, ix: -0.2, iy: -2.4 },
	{ x: 125.2, y: 508.55, font: 14.4, weight: 500, track: 0, icon: 18.7 / 14.4, wide: 418, tx: 0, ty: 2.3, ix: 2.2, iy: -1.4 },
];
/** What the title stands on in the three of them, in the note: a corner, a size, how round, which violet. */
const GROUND = [
	{ x: 32, y: 202.4, w: 336, h: 100.8, round: 4, hue: "#f1edfd" },
	{ x: 32, y: 383.3, w: 462, h: 41.1, round: 4, hue: "#eeeafd" },
	{ x: 99.3, y: 498.1, w: 116.8, h: 21, round: 10.8, hue: "#eeeafd" },
].map((g, i) => { const by = SIZE / FORMS[i].font; return { x: X + (g.x - FORMS[i].x) * by, y: Y + (g.y - FORMS[i].y) * by, w: g.w * by, h: g.h * by, round: g.round * by, hue: g.hue, by }; });
/** The middles of the note's other lines. */
const LINES = [166.4, 190.4, 315.3, 339.3, 363.3, 436.4, 460.4, 484.4, 508.6, 532.8, 556.8];
/** A part cut out of the note stands this far from its own corner. */
const EDGES = 32;
const between = (at: number) => {
	const i = clamp(Math.floor(at), 0, 1), t = at - i, mid = (k: keyof (typeof FORMS)[0]) => lerp(FORMS[i][k], FORMS[i + 1][k], t), font = Math.exp(lerp(Math.log(FORMS[i].font), Math.log(FORMS[i + 1].font), t)), zoom = SIZE / font;
	return { font, zoom, x: mid("x") + (960 - X) / zoom, y: mid("y") + (540 - Y) / zoom, line: mid("y"), weight: mid("weight"), track: mid("track"), icon: mid("icon"), wide: mid("wide"), tx: mid("tx"), ty: mid("ty"), ix: mid("ix"), iy: mid("iy") };
};
const FOLDER = "M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z", BARS = ["M8 10v4", "M12 10v2", "M16 10v6"];

/** The tip of the brush in its icon, and seen from the point it folds around: to the side of the handle and along it. */
const TIP = { x: 10.6, y: 21.9, side: (10.6 - FOLD.x + 21.9 - FOLD.y) * Math.SQRT1_2, down: (21.9 - FOLD.y - 10.6 + FOLD.x) * Math.SQRT1_2 }, FOLDS = 58;
/** How long the name Callout Studio is with the gap before the caret, in its own size. */
const GONE = 6.19;

/** The picture comes slowly nearer, by so much and towards this point, until the last rush. */
const NEARER = 0.055, TOWARDS = { x: 288, y: 486 };
/** The caret stands behind "before Friday.", and is 20 px high there. */
const END = { x: 325.2, y: 508.6, wide: 1.7, high: 20 };
/** Its middle and its size in the frame when the last rush begins. S06 draws it from there on. */
export const CARET = (() => {
	const { x, y, zoom } = between(2), by = 1 + NEARER, place = (k: "x" | "y", middle: number, at: number) => TOWARDS[k] + (middle + (END[k] - at) * zoom - TOWARDS[k]) * by;
	return { x: place("x", 960, x), y: place("y", 540, y), wide: END.wide * zoom * by, high: END.high * zoom * by };
})();
/** What rushes by is blurred: how much, at so many pixels a frame. */
export const blurOf = (speed: number) => clamp(Math.abs(speed) * 0.3 - 0.5, 0, 18);

const Folder: React.FC<{ size: number; stroke: number; drawn?: number; bars?: number[]; style?: CSSProperties }> = ({ size, stroke, drawn = 1, bars = [1, 1, 1], style }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={film.accent} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", overflow: "visible", ...style }}>
		{drawn > 0 && <path d={FOLDER} pathLength={1} strokeDasharray={drawn < 1 ? "1 1" : undefined} strokeDashoffset={1 - drawn} />}
		{BARS.map((d, i) => <path key={d} d={d} pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1.1 - 1.1 * bars[i]} />)}
	</svg>
);

const Shot: React.FC = () => {
	const f = useCurrentFrame(), b = beat;
	const body = useMemo(() => cut(scene("forms"), ".callout", { w: 400, h: 140 }), []), arrow = useMemo(() => cut(scene("forms"), ".cs-fold-arrow", { w: 20, h: 29 }), []);
	const outline = useMemo(() => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", FOLDER); return p; }, []);

	// The logo becomes a callout: the brush draws the folder, the name is deleted and typed anew, and the colour spreads.
	const drawn = ramp(f, b(0.65), b(0.8), ease.inOut), tip = outline.getPointAtLength(outline.getTotalLength() * drawn), small = ramp(f, b(0.32), b(0.32), ease.inOut);
	const kept = 1 - ramp(f, b(0.5), 32, ease.inOut), typed = Math.floor(clamp((f - b(1.7)) / 4.4, 0, 11));
	// When the folder is drawn, the brush folds up again and is the first of its three bars.
	const fold = ramp(f, FOLDS, 15, ease.inOut), shut = ramp(f, FOLDS, 9, ease.inOut), swell = 1 + 0.12 * Math.sin(Math.PI * ramp(f, b(1.5), 16, ease.soft)), unit = ICON.size / 24;
	const painter = (() => {
		const by = lerp(1, 0.6, small), turn = 45 + 10 * small, rad = (turn * Math.PI) / 180, c = Math.cos(rad) * by, s = Math.sin(rad) * by;
		const x = lerp(TIP.x, tip.x, small) - TIP.side * c + TIP.down * s, y = lerp(TIP.y, tip.y, small) - TIP.side * s - TIP.down * c, to = (from: number, bar: number) => lerp(from, 12 + (bar - 12) * swell, fold) - 12;
		return { x: BADGE.left + BADGE.size / 2 + to(x, 8) * unit, y: 540 + to(y, 12) * unit, turn: turn * (1 - shut), open: by * (1 - shut), long: lerp(by, (4 / 21.96) * swell, fold), wide: ICON.stroke * unit * lerp(lerp(1, 0.72, small), swell, fold), fill: `rgba(249,247,255,${small})` };
	})();
	const spread = ramp(f, b(3.12), b(0.55), ease.out);

	// Then the page comes, and brakes three times, each time a moment before the voice names the place.
	const place = ramp(f, b(4.6), b(0.95), ease.camera), come = (n: number) => ramp(n, b(4.65), b(1.1), ease.out);
	const stop = (n: number) => ramp(n, b(6.65), b(0.9), ease.camera) + ramp(n, b(8.1), b(0.85), ease.camera);
	const pose = between(stop(f)), at3 = stop(f);

	// The last rush: the sentence goes up and away, and the window of S06 comes on the same page.
	const end = SHOTS.S05.durationInFrames, off = (n: number) => RUSH.far * rushed(n - end), going = f >= end + RUSH.from;
	const blur = blurOf(Math.abs(between(stop(f + 0.5)).line - between(stop(f - 0.5)).line) * pose.zoom + 1500 * (come(f + 0.5) - come(f - 0.5)) + off(f + 0.5) - off(f - 0.5));
	// Title and page hold their places against each other, but the whole picture comes slowly nearer, so no stop is a standstill.
	// (Turned by a hair, text is not rounded to whole pixels, and does not tremble under the slow approach.)
	const push = 1 + NEARER * ramp(f, b(3.1), end + RUSH.from - b(3.1), ease.linear), up = off(f) / push;
	const zoom = pose.zoom, cam = { zoom, x: pose.x, y: pose.y + (up - 1500 * (1 - come(f))) / zoom };
	// The violet under the title: it opens around it, and changes its shape on the way from one place to the next.
	const open = ramp(f, b(4.8), b(0.75), ease.camera), leg = at3 > 1 ? 1 : 0, turn = at3 - leg, near = (k: "x" | "y" | "w" | "h" | "round") => lerp(GROUND[leg][k], GROUND[leg + 1][k], turn);

	const size = Math.exp(lerp(Math.log(LOGO), Math.log(SIZE), place)), font = Math.min(size, lerp(32, pose.font, place)), badge = BADGE.size, face = badge * 0.5966;
	const at = { x: lerp(NAMED.x, X, place), y: lerp(540, Y, place) }, icon = { size: lerp(face, SIZE, place), x: lerp(BADGE.left + badge / 2, X - pose.icon * SIZE + SIZE / 2, place) };
	const hug = { x: icon.x - size * 1.42, y: at.y - size * 0.95, w: (at.x - icon.x + size * 8.7) * lerp(0.22, 1, spread), h: size * 1.9, round: size * 0.25 }, side = (k: keyof typeof hug) => lerp(hug[k], near(k), open);
	const ground = { left: side("x"), top: side("y"), width: side("w"), height: side("h"), borderRadius: side("round"), background: mix(GROUND[leg].hue, GROUND[leg + 1].hue, turn) };
	// A line that rushes by dissolves before it touches the violet; only the words beside the pill may come close.
	const clear = (i: number) => { const y = 540 + (LINES[i] - cam.y) * zoom; return !going && i !== 8 && LINES[i] ? ramp(Math.max(ground.top - y, y - ground.top - ground.height), 40, 55, ease.linear) : 1; };
	/** The new name with the caret behind it, `thin` of its full width. While the old name is there, the caret goes back along it and wipes it out. */
	const line = (thin: number) => <span style={{ position: "relative" }}>{"Launch plan".slice(0, typed) || "\u200b"}{f >= b(0.3) && f < b(3.1) && <i style={{ position: "absolute", left: typed ? "102%" : `${GONE * kept}em`, opacity: ramp(f, b(0.3), 6, ease.linear), top: "-0.02em", bottom: "-0.02em", width: 10, transformOrigin: "0 0", transform: `scaleX(${thin})`, background: film.accent }} />}</span>;
	return (
		<Stage>
			<svg width={0} height={0} style={{ position: "absolute" }}><filter id="rush" x="-2%" y="-10%" width="104%" height="120%"><feGaussianBlur stdDeviation={`0 ${blur}`} /></filter></svg>
			<div style={{ position: "absolute", inset: 0, transformOrigin: `${TOWARDS.x}px ${TOWARDS.y}px`, transform: f > b(3.1) ? `scale(${push}) rotate(0.01deg)` : undefined }}>
			{come(f) > 0 && (
				<div style={{ position: "absolute", inset: 0, overflow: "hidden", filter: blur > 0.3 ? "url(#rush)" : undefined }}>
					<div style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: 1500 * (1 - come(f)) - 420, background: "#fff" }} />
					<Camera {...cam}>
						<Window scene={scene("forms")} size={[pose.wide, 1000]} shadow={0} lights={false}
							patches={[
								// A part that can scroll is drawn by itself, and its text trembles under the slow approach.
								{ on: ".cm-scroller", style: { overflow: "visible" } },
								{ on: ".view-header, .workspace-tab-header-container, .status-bar, .inline-title", style: { opacity: 0 } },
								{ on: ".cm-line:not(.cs-heading-callout)", style: (i) => ({ opacity: lerp(0.3, 1, i === 8 ? ramp(at3, 1.4, 0.45, ease.linear) : 0) * clear(i) }) },
								{ on: ".callout", style: { opacity: ramp(at3, 0.55, 0.35, ease.linear) } },
								// Above the sentence the heading would be cut by the edge of the frame; and the pill of the sentence is the title itself.
								{ on: ".cs-heading-callout", style: { opacity: 0 } },
								{ on: ".cs-inline-callout", style: { opacity: 1 - ramp(at3, 1, 0.3, ease.linear) } },
							]} />
					</Camera>
				</div>
			)}
			{at3 > 1.6 && !going && <div style={{ position: "absolute", left: 960 + (END.x - cam.x) * zoom - (END.wide * zoom) / 2, top: 540 + (END.y - END.high / 2 - cam.y) * zoom, width: END.wide * zoom, height: END.high * zoom, borderRadius: END.wide * zoom, background: film.accent, opacity: ramp(at3, 1.6, 0.3, ease.linear) * blink(f, b(8.95)) }} />}
			<div style={{ position: "absolute", inset: 0, transform: going ? `translateY(${-up}px)` : undefined, filter: going && blur > 0.3 ? "url(#rush)" : undefined }}>
				{spread > 0 && (
					<div style={{ position: "absolute", overflow: "hidden", opacity: ramp(f, b(3.12), 5), ...ground }}>
						{at3 < 0.5 && <div style={{ position: "absolute", left: near("x") - ground.left - EDGES * GROUND[0].by, top: near("y") - ground.top - EDGES * GROUND[0].by - 2, transformOrigin: "0 0", transform: `scale(${GROUND[0].by})`, opacity: ramp(f, b(5.15), 14, ease.soft) * (1 - ramp(at3, 0, 0.3, ease.soft)) }}><Obsidian scene={body} background="none" patches={[{ on: ".callout", style: { width: 336, boxSizing: "border-box", background: "none" } }, { on: ".callout-title", style: { visibility: "hidden" } }]} /></div>}
						{at3 > 0.6 && at3 < 1.4 && <div style={{ position: "absolute", left: (211.6 - 32 - EDGES) * GROUND[1].by + 1.1, top: (390.5 - 383.3 - EDGES) * GROUND[1].by + 1.9, transformOrigin: "0 0", transform: `scale(${GROUND[1].by})`, opacity: ramp(at3, 0.8, 0.2) * (1 - ramp(at3, 1, 0.12)) }}><Obsidian scene={arrow} background="none" /></div>}
					</div>
				)}
				<div style={{ position: "absolute", left: icon.x + pose.ix * place - badge / 2, top: at.y + pose.iy * place - badge / 2, transform: `scale(${icon.size / face})` }}>
					<Badge size={badge} frame={1 - ramp(f, b(3.12), 12, ease.soft)}>
						<Folder size={face} stroke={lerp(1.65, 2, place)} drawn={drawn} bars={BARS.map((_, i) => (i ? pop(f, FOLDS + 4 + i * 4) : fold < 1 ? 0 : 1))} style={{ transform: `scale(${swell})` }} />
					</Badge>
				</div>
				{fold < 1 && <Folded {...painter} />}
				{kept > 0 && <div style={{ position: "absolute", inset: 0, clipPath: kept < 1 ? `inset(0 ${1920 - NAMED.x - GONE * LOGO * kept - 4.5}px 0 0)` : undefined }}><Title {...NAMED} /></div>}
				<div style={{ position: "absolute", left: at.x + pose.tx * place, top: at.y + pose.ty * place, WebkitFontSmoothing: place > 0.5 ? "antialiased" : undefined, transformOrigin: "0 0", transform: `scale(${size / font}) translateY(-50%)`, whiteSpace: "pre", lineHeight: 1.1, fontSize: font, fontWeight: lerp(700, pose.weight, place), letterSpacing: `${lerp(-0.02, pose.track, place)}em`, color: film.accent }}>{line((lerp(0.9, 0.5, place) * font) / size)}</div>
			</div>
			</div>
			{going && <Making f={f - end} />}
		</Stage>
	);
};
export const S05: React.FC = () => <Ready><Shot /></Ready>;
