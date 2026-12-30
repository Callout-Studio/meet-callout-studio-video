import { spring, useCurrentFrame } from "remotion";
import { At, Camera, Stage, type Shot as Pose } from "../film/Camera";
import { clamp, ease, lerp, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { take } from "../obsidian/library";
import { morphing } from "../obsidian/morph";
import type { Patch } from "../obsidian/Obsidian";
import { blink, rhythm, stateAt, Typing, type TakeData } from "../obsidian/Take";
import { film } from "../theme";
import { FPS, SHOTS } from "../timing";

/**
 * S10. "Built around the way you write." One sentence in the real editor, and nothing else. Its words
 * come in one after another, already in their form, and the icon of each pill does what it pictures:
 * the bulb lights up, the popper pops. There is no caret: the one of S09 fades as the first word comes.
 * Only the last word is typed, in its syntax, and there the caret fades in; the word is a pill one key
 * after the caret has left it. The page streams to the left; then the camera shows the whole line, and
 * stays. S11 goes back from it, and it stands in a note.
 */
export const stills = { words: 52, raw: 192, pills: 292 };

/** Where the caret stands after every key, in the app's pixels (measured). */
const CARET = [100, 105.7, 110.2, 114, 123.8, 133, 142, 147.8, 154.5, 164.3, 173.6, 177.4, 181.3, 186.7, 193.4, 167.4, 176.3, 182.3, 191.5, 200.9, 210.3, 220, 224.4, 229.6, 239, 248.3, 252.7, 265.7, 274.6, 283.2, 287.7, 293.4, 297.9, 310.9, 314.7, 324.1, 329.8, 336.5, 345.5, 354.6, 364, 370.8, 350.5, 356.3, 360.8, 370.5, 376.4, 385.7, 389.5, 398.7, 407.8, 413, 418.7, 425.5, 438.5, 444.4, 448.3, 453.5, 462.6, 469.2, 422.5];
/** The finished line and the height of its middle. */
export const LINE = { from: 100, to: 422.5, middle: 164.4 };
/** The page is wider than in the take, so that its edges are never seen. */
const WIDE = 1200;
/** The caret as S09 leaves it, and the furthest right it gets in the frame before the page streams. */
const START = { x: 520, zoom: 7 }, STREAM = 1640;
/** The camera on the whole line, in the last picture. (Turned by a hair, text is not rounded to whole pixels.) */
export const END: Pose = { x: (LINE.from + LINE.to) / 2, y: LINE.middle, zoom: 4.7, rotate: 0.01 };

/** The take begins with "And it's". The film leaves that out. */
const OUT = "And it's ", script = ((): TakeData => {
	const t = take("sentence"), from = t.marks.start;
	return { ...t, scene: { ...t.scene, w: WIDE, h: 420, view: [WIDE, 420] }, lines: t.lines.map((l) => l.replace(OUT, "")), states: t.states.slice(from).map((s, i) => (i ? s : { ...s, l: [0] })), marks: Object.fromEntries(Object.entries(t.marks).map(([name, at]) => [name, at - from])) };
})();
/** The finished line, without its caret. */
export const SENTENCE = script.lines[script.states.at(-1)!.l[0]].replace(/<i class="film-caret">.*?<\/i>/, "").replace(/^<div[^>]*>|<\/div>$/g, "");
/** When "built", "around", "the", "way" and "you" come in, and the state of the take that ends with each of them. */
const WORDS = [4, 28, 42, 56, 74], ENDS = [15, 21, 25, 29, 42];
/** From here on the last word is typed. */
const TYPE = 110;
const typing = rhythm({ ...script, states: script.states.slice(ENDS[4]), marks: { "write-raw": script.marks["write-raw"] - ENDS[4], end: script.marks.end - ENDS[4] } }, { at: TYPE, seed: 4, hit: { "write-raw": 220, end: 234 } });
const keys = script.states.map((_, i) => (i === 0 ? -Infinity : i <= ENDS[4] ? WORDS[ENDS.findIndex((end) => i <= end)] : typing[i - ENDS[4]]));
/** The caret of S09 is gone when the first word comes, and one comes back with the first key of the last word. */
const caretOn = (f: number) => (f < TYPE - 10 ? 1 - ramp(f, 0, WORDS[0], ease.linear) : ramp(f, typing[1] - 4, 6, ease.linear));
/** For the change from raw text to a pill: what came in as a whole word never was raw. */
const typed = keys.map((at, i) => (i > ENDS[4] ? at : -Infinity));

/** The words of the line that are plain text come up one by one. */
const arriving = (f: number): Patch => ({ on: ".cm-content .cm-line", run: (line) => {
	const texts = [...line.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && /around|the|way/.test(n.textContent!)), undo: (() => void)[] = [];
	for (const node of texts) {
		const parts = node.textContent!.split(/(\s+)/).filter(Boolean).map((part) => {
			const n = ["around", "the", "way"].indexOf(part);
			if (n < 0) return document.createTextNode(part);
			const span = document.createElement("span"), p = ramp(f, WORDS[n + 1], 18, ease.out);
			span.textContent = part;
			span.style.cssText = `display:inline-block;opacity:${ramp(f, WORDS[n + 1], 9, ease.linear)};transform:translateY(${9 * (1 - p)}px)`;
			return span;
		});
		(node as ChildNode).replaceWith(...parts);
		undo.push(() => { parts[0].before(node); for (const part of parts) part.remove(); });
	}
	return () => { for (const back of undo) back(); };
} });

const pill = (type: string) => `.cs-inline-callout[data-callout=${type}]`;
/**
 * The pills that come in with a small spring: when, and the middle of each in the app's pixels (measured).
 * The browser rounds the place of a scaled element to whole pixels of the app, and that of a resting one not: a pill
 * that is scaled itself jumps by one when it rests. So the whole line is scaled around the middle of the
 * pill, with nothing but the pill in sight: the line begins at a whole pixel, and the pill is drawn as it is at rest.
 */
const COMING = [{ type: "idea", at: WORDS[0], x: 131.5 }, { type: "win", at: WORDS[4], x: 316.9 }];
/** By then the spring is at rest, to a hundredth of a pixel. */
const REST = 90;
const springing = (f: number) => COMING.filter(({ at }) => f >= at && f < at + REST);
const hidden = (on: string): Patch => ({ on, style: { visibility: "hidden" } });
/** A swing that rings out. */
const swing = (t: number, long: number) => (t < 0 ? 0 : Math.sin(t / long) * Math.exp(-t / (long * 2.6)));

/** Turns and scales the drawing in an icon, not the icon: that would be rounded to whole pixels too, and jump at rest. */
const drawing = (type: string, origin: string, transform: string): Patch => ({ on: `${pill(type)} svg`, style: { overflow: "visible" }, run: (svg) => {
	const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
	g.append(...svg.childNodes);
	g.style.cssText = `transform-box:view-box;transform-origin:${origin};transform:${transform}`;
	svg.append(g);
	return () => { svg.append(...g.childNodes); g.remove(); };
} });

/** What the icons do, each what it pictures. `born` is when the pill of "write" is there. */
const icons = (f: number, born: number): Patch[] => {
	// The bulb rocks, and lights up: it fills, and rays go out from it.
	const bulb = f - WORDS[0] - 6, lit = ramp(bulb, 4, 8, ease.out) * (1 - ramp(bulb, 46, 24, ease.soft)), rays = clamp((bulb - 4) / 28);
	// The popper draws back, and shoots what flies out of it.
	const pop = f - WORDS[4] - 6, shot = spring({ frame: pop - 8, fps: FPS, config: { damping: 9, stiffness: 170 } }), kick = swing(pop - 8, 3.4) - 0.6 * ramp(pop, 0, 8, ease.out) * (1 - ramp(pop, 8, 4, ease.in));
	// The bars of the board grow one after another.
	const bar = (n: number) => ramp(f, born + 10 + n * 6, 14, ease.out);
	return [
		drawing("idea", "50% 80%", `rotate(${(16 * swing(bulb, 3.6)).toFixed(4)}deg) scale(${1 + 0.18 * Math.sin(Math.PI * clamp(bulb / 18))})`),
		{ on: `${pill("idea")} svg > g`, run: (icon) => {
			if (rays <= 0 || rays >= 1) return;
			const g = document.createElementNS("http://www.w3.org/2000/svg", "g"), from = 9 + 2 * ease.out(rays), to = from + 3 * Math.sin(Math.PI * rays);
			g.innerHTML = [-150, -120, -90, -60, -30].map((deg) => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return `<path d="M${12 + c * from} ${9 + s * from}L${12 + c * to} ${9 + s * to}"/>`; }).join("");
			icon.append(g);
			return () => g.remove();
		} },
		{ on: `${pill("idea")} svg path`, nth: 0, style: { fill: `color-mix(in srgb, currentColor ${34 * lit}%, transparent)` } },
		drawing("win", "0% 100%", `rotate(${(-14 * kick).toFixed(4)}deg) scale(${(1 + 0.12 * kick).toFixed(5)})`),
		// Every path but the cone (its two lines and its mouth) flies out of the mouth.
		{ on: `${pill("win")} svg path`, style: (i, el) => (i === 0 || el === el.parentElement!.lastElementChild || pop < 0 ? null : { transformBox: "view-box", transformOrigin: "10px 14px", transform: `scale(${pop < 8 ? 1 - ramp(pop, 0, 7, ease.in) * 0.75 : lerp(0.25, 1, shot)})`, opacity: pop < 8 ? 1 - ramp(pop, 2, 5, ease.linear) : 1 }) },
		...(f >= born ? [1, 2, 3].map((n): Patch => ({ on: `${pill("project")} svg path`, nth: n, attrs: { pathLength: "1" }, style: { strokeDasharray: "1 1.4", strokeDashoffset: String(1.2 * (1 - bar(n - 1))), opacity: bar(n - 1) > 0 ? 1 : 0 } })) : []),
	];
};

/** The sentence as it is at frame `f`, on nothing. */
const Sentence: React.FC<{ f: number; cam: Pose; caret?: number; wide?: number }> = ({ f, cam, caret = 0, wide = 5 }) => {
	const state = stateAt(keys, f), layers = springing(f);
	const line = (at: number, lit: number, patches: Patch[]) => (
		<Typing take={script} state={at} background="none" caret={lit} caretColor={film.accent} caretWidth={wide / cam.zoom} list={false} patches={[
			{ on: ".app-container", style: { "--background-primary": "transparent", "--background-secondary": "transparent", background: "transparent" } as React.CSSProperties },
			hidden(".inline-title, .view-header, .workspace-tab-header-container, .status-bar"), ...patches, ...icons(f, typed[script.marks.end]),
		]} />
	);
	return (
		<Camera {...cam}>
			<At x={(900 - WIDE) / 2} y={0}>
				{line(state, blink(f, Math.max(keys[state], typing[1])) * caret, [...morphing(script, typed, f, 16), ...(f < TYPE ? [arriving(f)] : []), ...layers.map(({ type }) => hidden(pill(type)))])}
				{layers.map(({ type, at, x }) => (
					<div key={type} style={{ position: "absolute", left: 0, top: 0, transformOrigin: `${x + (WIDE - 900) / 2}px ${LINE.middle}px`, transform: `scale(${lerp(0.6, 1, spring({ frame: f - at, fps: FPS, config: { damping: 11, stiffness: 190 } }))})`, opacity: ramp(f, at, 7, ease.linear) }}>
						{line(Math.min(state, ENDS[4]), 0, [hidden(".cm-content"), { on: pill(type), style: { visibility: "visible" } }])}
					</div>
				))}
			</At>
		</Camera>
	);
};

const Shot: React.FC = () => {
	const f = useCurrentFrame();
	const settle = ramp(f, 7, 130, ease.inOut), back = ramp(f, 218, 60, ease.camera), last = SHOTS.S10.durationInFrames - 1;
	const zoomAt = (n: number) => lerp(START.zoom, 5.8, ramp(n, 7, 130, ease.inOut));
	/** The page stands still until the caret has come far enough; from then on it follows, softly. */
	const follow = (n: number) => Math.max(LINE.from - (START.x - 960) / zoomAt(n), CARET[stateAt(keys, n)] - (STREAM - 960) / zoomAt(n));
	let x = 0, all = 0;
	for (let k = -20; k <= 20; k++) { const w = 1 + Math.cos((Math.PI * k) / 21); x += w * follow(f + k); all += w; }
	const zoom = Math.exp(lerp(Math.log(zoomAt(f)), Math.log(END.zoom), back)) * (1 + 0.02 * back * (1 - ramp(f, 234, last - 234, ease.linear)));
	const cam = { ...END, x: lerp(x / all, END.x, back), zoom };
	const fade = 150 * settle * (1 - back);
	return (
		<Stage color="#fff" dots={0}>
			<div style={{ position: "absolute", inset: 0, WebkitMaskImage: fade > 0 ? `linear-gradient(90deg, transparent, #000 ${fade}px)` : undefined }}>
				<Sentence f={f} cam={cam} caret={caretOn(f) * (1 - ramp(f, 294, 10, ease.linear))} wide={lerp(7, 5, settle)} />
			</div>
		</Stage>
	);
};
export const S10: React.FC = () => <Ready><Shot /></Ready>;
