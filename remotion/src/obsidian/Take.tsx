/**
 * Typing, played back. A take is a list of states recorded from the real editor
 * (scripts/obsidian/record.mjs), one per key. A shot decides when every key falls
 * with `rhythm`, asks `stateAt` which state a frame shows, and draws it with <Typing>.
 */
import type { CSSProperties, ReactNode } from "react";
import { clamp, ease, ramp, seeded } from "../lib/motion";
import { FPS } from "../timing";
import { Obsidian, type Patch, type Scene } from "./Obsidian";

export interface TakeState {
	/** The key that led here: a letter, "\n", or "<Enter>", "<click>"… */
	k: string;
	/** The lines on screen, as indexes into `lines`. */
	l: number[];
	/** Caret inside an input field, in window coordinates. In a note the caret is part of the text. */
	c?: number[];
	/** Selected areas, in window coordinates: x, y, width, height. */
	m?: number[][];
	/** The open suggestion list, as an index into `lists`. */
	p?: number;
	/** Insides of the watched elements, as indexes into `bits`. */
	w?: number[];
}
export interface TakeData {
	scene: Scene;
	watch: string[]; lines: string[]; bits: string[];
	lists: { html: string; box: number[] }[];
	states: TakeState[];
	/** Named moments: name -> index of a state. */
	marks: Record<string, number>;
}

interface Rhythm {
	/** Frame of the first key. */
	at?: number;
	/** Letters per second. */
	cps?: number;
	seed?: number;
	/** Rest after a named moment, in seconds. */
	rest?: Record<string, number>;
	/** Letters per second from a named moment on. */
	pace?: Record<string, number>;
	/** The frame a named moment falls on; the keys before it stretch or squeeze to fit. */
	hit?: Record<string, number>;
}

/** When every state of a take comes in, in frames. Uneven, the way people type. */
export const rhythm = (take: TakeData, { at = 0, cps = 14, seed = 1, rest = {}, pace = {}, hit = {} }: Rhythm = {}) => {
	const rand = seeded(seed), frames = [-Infinity];
	const names = Object.entries(take.marks);
	let t = at, speed = cps, before = "", segment = 1, from = at;
	for (let i = 1; i < take.states.length; i++) {
		const ch = take.states[i].k;
		let w = 0.72 + rand() * 0.56;
		if (ch === before) w *= 0.8;
		if (/^[A-Z]$/.test(ch)) w *= 1.35;
		if (/^[[\]{}|!#>*]$/.test(ch)) w *= 1.15;
		if (/^[.,?:]$/.test(before)) w *= 1.9; else if (before === " ") w *= 1.15;
		if (ch === "\n" || ch.length > 1) w *= 1.6;
		t += (w * FPS) / speed;
		frames.push(t);
		before = ch;
		for (const [name, index] of names) {
			if (index !== i) continue;
			if (hit[name] != null) {
				const k = (hit[name] - from) / (t - from);
				for (let j = segment; j <= i; j++) frames[j] = from + (frames[j] - from) * k;
				t = hit[name];
			}
			if (rest[name]) t += rest[name] * FPS;
			if (pace[name]) speed = pace[name];
			segment = i + 1; from = t;
		}
	}
	return frames;
};

/** Index of the state shown at `frame`. */
export const stateAt = (frames: number[], frame: number) => {
	let low = 0, high = frames.length - 1;
	while (low < high) { const mid = (low + high + 1) >> 1; if (frames[mid] <= frame) low = mid; else high = mid - 1; }
	return low;
};

/** 1 while keys are coming; once they stop it blinks: half a second on, half a second off. */
export const blink = (frame: number, lastKey: number) => {
	const since = (frame - (Number.isFinite(lastKey) ? lastKey : 0)) / FPS;
	if (since < 0.53) return 1;
	const p = (since % 1.06) / 1.06;
	return p < 0.5 ? 1 - ramp(p, 0.44, 0.06, ease.linear) : ramp(p, 0.94, 0.06, ease.linear);
};

interface Props {
	take: TakeData;
	/** Which state to show: an index, or the name of a moment. */
	state: number | string;
	/** 0 to 1: how lit the caret is. */
	caret?: number;
	/** Thickness of the caret in the app's pixels; make it thinner when the camera is close. */
	caretWidth?: number;
	caretColor?: string;
	/** Draw the suggestion list, when the state has one. */
	list?: boolean | CSSProperties;
	theme?: "light" | "dark";
	patches?: Patch[];
	slots?: Record<string, ReactNode>;
	className?: string;
	background?: string;
	style?: CSSProperties;
	children?: ReactNode;
}

export const resolveState = (take: TakeData, state: number | string) => {
	if (typeof state === "number") return clamp(state, 0, take.states.length - 1);
	if (!(state in take.marks)) throw new Error(`No moment called ${state}; there are ${Object.keys(take.marks).join(", ")}`);
	return take.marks[state];
};

/** What the note's text area holds in a state. */
export const linesOf = (take: TakeData, state: number | string) => take.states[resolveState(take, state)].l.map((n) => take.lines[n]).join("");

export const Typing: React.FC<Props> = ({ take, state, caret = 1, caretWidth = 1.6, caretColor, list = true, theme = "light", patches = [], slots, className, background, style, children }) => {
	const s = take.states[resolveState(take, state)];
	const live: Patch[] = [
		{ on: ".workspace-leaf.mod-active .cm-content", html: s.l.map((n) => take.lines[n]).join("") },
		...(s.w ?? []).map((n, i): Patch | null => (n < 0 ? null : { on: take.watch[i], html: take.bits[n] })).filter((p): p is Patch => p !== null),
	];
	const popup = list && s.p != null ? take.lists[s.p] : null;
	return (
		<Obsidian
			scene={take.scene} theme={theme} slots={slots} className={className} background={background}
			patches={[...live, { on: "[data-film-skip]", style: { display: "none" } }, ...patches]}
			style={{ "--caret-on": caret, "--caret-w": `${caretWidth}px`, ...(caretColor ? { "--caret": caretColor } : {}), ...style } as CSSProperties}
		>
			{s.m?.map(([x, y, w, h], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: h, background: "rgba(120,82,238,.24)", mixBlendMode: "multiply" }} />)}
			{s.c && <div style={{ position: "absolute", left: s.c[0] - caretWidth * 0.3, top: s.c[1], width: caretWidth, height: s.c[3], borderRadius: caretWidth, background: caretColor ?? "currentColor", opacity: caret }} />}
			{popup && <ob-body class={take.scene.cls.replace(/theme-(light|dark)/, `theme-${theme}`)} style={{ position: "absolute", inset: 0, background: "transparent", overflow: "visible", ...(typeof list === "object" ? list : {}) }} dangerouslySetInnerHTML={{ __html: popup.html }} />}
			{children}
		</Obsidian>
	);
};
