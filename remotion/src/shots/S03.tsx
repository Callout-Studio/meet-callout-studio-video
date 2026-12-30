import type { CSSProperties, ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage, type Shot as View } from "../film/Camera";
import { Mascot, type Act } from "../film/Mascot";
import { Window } from "../film/Window";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { take } from "../obsidian/library";
import { morphing } from "../obsidian/morph";
import type { Patch } from "../obsidian/Obsidian";
import { blink, rhythm, stateAt } from "../obsidian/Take";
import { film, mix } from "../theme";
import { beat, FPS, SHOTS } from "../timing";
import { ANIMATIONS } from "../vendor/mascot/mascotAnimations";
import { FLAT } from "./S01";

/**
 * S03. "Yes, you can use callouts, but you only get a fixed set, and they all look much the same." Obsidian by itself:
 * a deadline, an idea, a decision, a win. Four names, four times the same blue box with
 * the same pencil. Nobody says it; the camera steps back until it is plain to see. Every pencil is drawn once,
 * when its box comes, and then keeps still. At the end S04's brush comes in and looks at them.
 */
export const stills = { same: beat(6.16) };

/** The four boxes as S03 leaves them and S04 colours them: size of the window, and the camera. */
export const SHEET: [number, number] = [460, 620];
/** The middle of "Send the deck by Friday" in this note, and how close it is on the cut: 62 % of the frame. */
export const LINE = { x: 122.746, y: 165.06, k: 6.7568 };
/** The note, seen by the camera. S02 already ends with this very drawing, so nothing but the frame number changes on the cut. */
export const Note: React.FC<{ view: View; state?: number; caret?: number; caretWidth?: number; patches: Patch[]; children?: ReactNode }> = ({ view, state = 0, caret = 0, caretWidth, patches, children }) => (
	<Camera {...view} rotate={0.01}>
		{children}
		<At x={0} y={0}>
			<Window take={take("unknown")} state={state} size={SHEET} shadow={0} lights={false} className="look-stock" caret={caret} caretColor={film.accent} caretWidth={caretWidth} patches={[...FLAT, ...patches]} />
		</At>
	</Camera>
);
/** What stands around the line in the note: name, header, status bar. */
export const AROUND = ".inline-title, .view-header, .workspace-tab-header-container, .status-bar";
/** How wide a text of the note is, in the app's pixels. */
export const widthOf = (() => {
	let pen: CanvasRenderingContext2D | null = null;
	return (words: string) => { pen ??= document.createElement("canvas").getContext("2d")!; pen.font = "400 16px Inter"; return pen.measureText(words).width; };
})();
/** The caret behind "Friday", in the frame's own pixels, around the middle of the line at (x, y). S02 draws it too. */
export const LineCaret: React.FC<{ x?: number; y?: number; zoom?: number; lit: number }> = ({ x = 960, y = 540, zoom = LINE.k, lit }) => {
	const wide = Math.max(3, 1.35 * zoom), high = 19.9 * zoom;
	return <div style={{ position: "absolute", left: x + (widthOf("Send the deck by Friday") / 2 - 0.3) * zoom, top: y - high / 2, width: wide, height: high, borderRadius: wide, background: film.accent, opacity: lit }} />;
};
export const VIEW = { x: 230, y: 281, zoom: 3.7 };
/** The window's edge, as fine at this zoom as `windowShadow` is at 1. */
export const EDGE = "0 0 0 .28px rgba(31,27,46,.2), 0 2px 9px rgba(31,27,46,.05), 0 8px 34px rgba(31,27,46,.07)";
/** The brush that S04 brings in from the right: the middle of its bristles, and how large it is. */
export const BRUSH = { size: 620, x: 620 * (6.05 / 24), y: 620 * (17.25 / 24) };
/** It sets out this many frames before the cut. */
export const EARLY = 30;

/**
 * What its face does, step by step, in frames; it begins ten frames before the brush does. It looks at the boxes, blinks,
 * takes aim with narrow eyes, squeezes them shut for the press at frame 32 of S04, and is overjoyed by what it did.
 */
const step = (frames: number, to: object = {}, ease = "out") => ({ ms: (frames * 1000) / FPS, to, ease });
Object.assign(ANIMATIONS, { stamp: {
	intro: [step(10, { eyes: "dot", mouth: "grin", fill: 1, gaze: [-0.55, 0] })],
	body: [
		step(20), step(6, { gaze: [-0.6, -0.45], rot: 4, mouth: "smile", fill: 0 }), step(4), // -4: at the uppermost box
		step(3, { eyes: "shut", rot: 0 }), step(4, { eyes: "dot", gaze: [-0.55, 0.45], rot: -5 }), step(6), // 13: at the lowest one
		step(5, { eyes: "narrow", mouth: "smirk", gaze: [0, 0.3], rot: 0 }), step(8, { gaze: [0, 0.55] }, "inOut"), // 26: aims
		step(3, { eyes: "squint", mouth: "flat", gaze: [0, 0] }), step(7), // 36: presses
		step(5, { eyes: "big", mouth: "grin", fill: 1, gaze: [-0.2, 0] }, "outBack"), step(4, { gaze: [-0.6, -0.4] }), step(5, { gaze: [0.5, 0.35] }, "inOut"), // 50: looks around
		step(4, { eyes: "happy", gaze: [0, 0] }, "outBack"),
	],
	loop: [step(60)],
} });
/** In S04, on its last leap, it lets go of the face, which goes back into the stripe: the plain brush. */
const ACTING = [{ at: 0, hold: "stamp" }, { at: EARLY + 10 + 62, release: true }] as unknown as Act[];

/** Where the brush is and how it holds itself. `squash` presses it onto the paper, below 0 it is stretched; `thin` makes it narrow; `lift` is how high it is over the paper; `fill` is the colour inside. */
export interface Pose { x: number; y: number; turn?: number; squash?: number; scale?: number; thin?: number; lift?: number; fill?: string; stroke?: number; shadow?: number }
/** The brush: the middle of its bristles is at (x, y). `f` counts from the first frame of S04. */
export const Presser: React.FC<Pose & { f: number }> = ({ f, x, y, turn = 0, squash = 0, scale = 1, thin = 1, lift = 0, fill = "#fff", stroke = 1.75, shadow = 1 }) => (
	<div style={{ position: "absolute", left: x - BRUSH.x, top: y - BRUSH.y, transformOrigin: `${BRUSH.x}px ${BRUSH.y}px`, transform: `scale(${scale * thin * (1 + squash * 0.7)}, ${scale * (1 - squash)}) rotate(${turn}deg)`, filter: shadow > 0 ? `drop-shadow(0 ${lerp(16, 58, lift) * shadow}px ${lerp(20, 44, lift) * shadow}px rgba(31,27,46,${lerp(0.18, 0.13, lift) * shadow}))` : undefined }}>
		<Mascot size={BRUSH.size} stroke={stroke} fill={fill} acts={ACTING} clock={f + EARLY + 10} />
	</div>
);
/** Its way in: a leap from the right edge to a little above the middle. It goes a bit too far and comes back, and its handle swings after it. */
export const arriving = (f: number) => {
	const go = pop(f, -EARLY, { damping: 13.5, stiffness: 95, mass: 1 }), swing = pop(f, -EARLY + 4, { damping: 9, stiffness: 95, mass: 1 }), high = Math.sin(Math.PI * clamp(go));
	return { x: lerp(2350, 960, go), y: lerp(330, 430, go) - 90 * high, turn: 30 * (1 - swing), lift: 0.35 + 0.4 * high };
};

const Shot: React.FC = () => {
	const f = useCurrentFrame(), b = beat, unknown = take("unknown");
	const keys = rhythm(unknown, {
		at: b(1.02), seed: 6,
		hit: { "deadline-raw": b(2.05), deadline: b(2.6), "idea-half": b(3.3), "idea-raw": b(3.45), idea: b(3.8), "decision-half": b(4.72), "decision-raw": b(4.86), decision: b(5.18), "win-half": b(5.86), "win-raw": b(6), win: b(6.42) },
	});
	// Until HOME the caret stands behind "Friday", exactly as S02 left it; then it goes to the front of the line and types.
	const HOME = b(0.78), state = stateAt(keys, f), lit = blink(f, f < HOME ? 0 : state ? keys[state] : HOME);

	// From one line to four boxes: a step back while the first name is typed, then one long one.
	const near = ramp(f, b(0.95), b(1.2), ease.inOut), back = ramp(f, b(2.2), 226, ease.camera);
	const through = (line: number, raw: number, all: number) => lerp(lerp(line, raw, near), all, back);
	const zoom = Math.exp(through(Math.log(LINE.k), Math.log(5.2), Math.log(VIEW.zoom)));
	const cam = { x: through(LINE.x, 172, VIEW.x), y: through(LINE.y, 168, VIEW.y), zoom };

	// White at first, like the page it is; then the page turns out to be a window.
	const page = ramp(f, b(2.3), b(2.4), ease.inOut);
	const next = f - SHOTS.S03.durationInFrames;
	return (
		<Stage color={mix("#ffffff", film.bg, page)} dots={page}>
			<Note view={cam} state={state} caret={f < HOME ? 0 : lit} caretWidth={lerp(1.35, 2, back)} patches={[
				...morphing(unknown, keys, f),
				{ on: AROUND, style: { opacity: ramp(f, b(2.3), 40, ease.soft) * (1 - ramp(f, b(4.4), 40, ease.soft)) } },
				{ on: ".HyperMD-quote", style: { "--blockquote-border-color": "rgba(136,105,241,.32)" } as CSSProperties },
			]}>
				<div style={{ position: "absolute", width: SHEET[0], height: SHEET[1], borderRadius: 11, boxShadow: EDGE, opacity: page }} />
			</Note>
			{f < HOME && <LineCaret lit={lit} />}
			{next >= -EARLY && <Presser f={next} {...arriving(next)} />}
		</Stage>
	);
};
export const S03: React.FC = () => <Ready><Shot /></Ready>;
