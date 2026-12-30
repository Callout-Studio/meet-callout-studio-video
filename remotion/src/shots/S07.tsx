import type { CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Window } from "../film/Window";
import { clamp, drift, ease, lerp, pop, ramp } from "../lib/motion";
import { Icon } from "../lib/Icon";
import { Ready } from "../lib/Ready";
import { scene } from "../obsidian/library";
import type { Patch } from "../obsidian/Obsidian";
import { colors, dark, mix } from "../theme";
import { beat } from "../timing";

/**
 * S07. "You can use any colors you want, even gradients. And your colors update automatically to match light or
 * dark mode." The coral of S06 shrinks into the Base color of the real palette window. The hand picks
 * Gradient, makes it a little stronger, scrolls the settings down and switches on Gradient title
 * text. The live preview beside them never moves. Then the hand presses the window's own moon
 * ("Show dark mode"): the window goes, the callouts stay as a note, and the moon grows into a
 * round lens of night that glides over them and closes on the icon, where S08 begins.
 */
export const stills = { slider: 170, title: 262, lens: beat(10.1) };

/** The first colour of the palette Sunset, and the ink its second one gives a title. */
const BASE = "#ff7d63", INK = { light: "#955ac6", dark: "#c98bff" };

// Measured in the palette window (scripts/measure.mjs sunset, sunset-solid, sunset-style).
const BASE_DOT = { x: 874, y: 408 }, ROW_H = 66, DOT_R = 11, STYLE = { x: 889, y: 283 }, GRADIENT = { x: 889, y: 340 }, MOON = { x: 875, y: 349 }, TOGGLE = { x: 866, y: 684 };
const BAR = { x: 230, y: 194.5 }, BLOCK_H = 124.8, ICON = { x: 251.8, y: 216.5 }, knob = (v: number) => ({ x: 721.4 + ((v - 10) / 20) * 148.6, y: 560.3 });
/** The window with one colour is lower than the one with two. It is drawn so that its rows never jump. */
const LOWER = 95, SOLID_H = 525.5, GRADIENT_H = 715.5;
/** The note Sunday, its text as wide as the window's preview, so that its heading lies exactly on the preview's. */
const PAGE: [number, number] = [1500, 900], WIDTH = 368, HEAD = { x: (PAGE[0] - WIDTH) / 2, y: 161.2 };

/** The palette window just fills the frame from side to side: none of its edges is seen. */
const CLOSE = { x: 560.5, y: 330, zoom: 2.72 };
/** How far the settings are scrolled: to the slider, and to the last row. */
const TO_SLIDER = 98, TO_END = 184;
const GRADED = 73, HOLD = 138, DROP = 178, SWITCH = 236, NIGHT = 295;

/** The camera at the end, where the note stands. */
const REST = { x: BAR.x + WIDTH / 2, y: BAR.y + 107, zoom: 3.3 * 1.02 };
/** The callout's icon in the last picture: S08 opens the icon window there. */
export const SPOT = { x: 960 + (ICON.x - REST.x) * REST.zoom, y: 540 + (ICON.y - REST.y) * REST.zoom };
/** Where the hand presses the moon, in the frame. */
const BUTTON = { x: 960 + (MOON.x - CLOSE.x) * CLOSE.zoom, y: 540 + (MOON.y - TO_END - CLOSE.y) * CLOSE.zoom };

/** The preview's colours come from a style that is not part of the scene. The note Sunday uses the same palette, so its rules do. `v` is the slider's value. */
const tinted = (v: number, gradient = 1): Patch[] => {
	const p = v * 0.9, mixed = (rgb: string, k = 1) => `color-mix(in oklch, rgb(${rgb}) ${p * k}%, transparent)`;
	return [
		{ on: '[data-callout="palette-demo"]', attrs: { "data-callout": "evening" } },
		{ on: '.callout[data-callout="evening"], .cs-heading-callout[data-callout="evening"], .cs-inline-callout[data-callout="evening"]', style: { backgroundColor: mixed("255 110 85"), backgroundImage: gradient ? `linear-gradient(135deg, ${mixed("255 110 85", gradient)}, ${mixed("180 100 250", gradient)})` : "none" } },
	];
};
/** Gradient title text: the titles run from the first colour into the second, and so does the arrow at their end. */
const swept = (t: number, second: string): Patch[] => (t > 0 ? [
	{ on: '[data-callout="evening"] .cs-heading-title, [data-callout="evening"] .callout-title-inner, [data-callout="evening"] .cs-callout-payload', style: { backgroundImage: `linear-gradient(90deg, currentColor, color-mix(in oklch, ${second} ${100 * t}%, currentColor))`, backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" } },
	{ on: '[data-callout="evening"] .cs-fold-arrow', style: { color: `color-mix(in oklch, ${second} ${100 * t}%, currentColor)` } },
] : []);
const slider = (v: number): Patch[] => [
	{ on: ".cs-modal-stacked .slider-value", text: `${Math.round(v)}%` },
	{ on: ".cs-modal-stacked .slider", attrs: { step: "any", value: String(v) }, style: { "--slider-fill-ratio": `${(v - 10) / 20}` } as CSSProperties },
];

/** From stop to stop: [frame, x, y]. */
const along = (f: number, stops: [number, { x: number; y: number }][]) => {
	const i = clamp(stops.findLastIndex(([at]) => at <= f), 0, stops.length - 2), [from, a] = stops[i], [to, b] = stops[i + 1], t = ramp(f, from, to - from, ease.camera);
	return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
};

/** `at` shows one frame of it: S08 begins on the last one. */
export const Evening: React.FC<{ at?: number }> = ({ at }) => {
	const own = useCurrentFrame(), f = at ?? own, b = beat;
	const open = f >= b(1.2), graded = f >= GRADED, grow = ramp(f, GRADED, 18, ease.out);

	// The camera stands still while the window is open. (Turned by a hair, so that text which moves is not rounded to whole pixels.)
	const to = ramp(f, NIGHT + 2, b(1.4), ease.camera), creep = ramp(f, b(8), b(3.9), ease.linear);
	const cam = { x: lerp(CLOSE.x, REST.x, to), y: lerp(CLOSE.y, REST.y, to), zoom: lerp(CLOSE.zoom, 3.3, to) * (1 + 0.02 * creep), rotate: 0.01 };
	const see = (p: { x: number; y: number }) => ({ x: 960 + (p.x - cam.x) * cam.zoom, y: 540 + (p.y - cam.y) * cam.zoom });
	const scroll = TO_SLIDER * ramp(f, 86, 36, ease.inOut) + (TO_END - TO_SLIDER) * ramp(f, 190, 32, ease.inOut);
	const rolled = (p: { x: number; y: number }) => see({ x: p.x, y: p.y - scroll });

	// In: the coral of S06 shrinks into the window's Base color.
	const shrink = ramp(f, 0, b(1), ease.camera), aim = ramp(f, 0, b(0.7), ease.camera), into = see(BASE_DOT), flood = { x: lerp(960, into.x, aim), y: lerp(540, into.y, aim), r: Math.exp(lerp(Math.log(1200), Math.log(DOT_R * cam.zoom), shrink)) };

	const level = lerp(22, 27, ramp(f, HOLD + 4, DROP - HOLD - 8, ease.inOut)), title = ramp(f, SWITCH + 1, 26, ease.soft), on = ramp(f, SWITCH, 10, ease.inOut);
	// From the window's preview to the note: the coloured shapes stay, the words change, the block moves up.
	const note = ramp(f, NIGHT, b(0.6), ease.inOut), old = 1 - clamp(note / 0.42), fresh = clamp((note - 0.3) / 0.5), climb = ramp(f, NIGHT, b(0.75), ease.camera), RISE = 72.4, tall = lerp(BLOCK_H, 100.8, climb);
	const patches: Patch[] = [
		...tinted(level, graded ? grow : 0), ...slider(level), ...swept(title, INK.light),
		{ on: ".cs-modal-stacked .modal", style: { height: graded ? GRADIENT_H : SOLID_H } },
		{ on: ".cs-modal-stacked .callout-studio-adjust-col", style: { transform: `translateY(${-scroll}px)` } },
		{ on: ".cs-modal-stacked .setting-item", style: { opacity: old } },
		{ on: ".cs-modal-stacked .callout-studio-color-input", style: { opacity: shrink < 1 ? 0 : 1 } },
		// Gradient: the second colour comes in, and the rows below it make room. The button that goes with one colour fades.
		...(graded && grow < 1 ? [
			{ on: ".cs-modal-stacked .cs-editor-group:last-child .setting-items > .setting-item", style: (i: number) => (i === 1 ? { opacity: grow } : i > 1 ? { transform: `translateY(${-ROW_H * (1 - grow)}px)` } : null) },
			{ on: '.cs-modal-stacked [aria-label="Set each color separately"]', remove: "cs-hidden", style: { opacity: 1 - grow } },
		] as Patch[] : []),
		// The switch slides over, with its own colour behind it.
		...(on > 0 ? [
			{ on: ".cs-modal-stacked .mod-toggle .checkbox-container", add: "film-switch", style: { "--film-knob": `${lerp(2, 17, on)}px`, backgroundColor: `color-mix(in oklab, var(--interactive-accent) ${100 * on}%, var(--background-modifier-border-hover))` } as CSSProperties },
		] : []),
		...(note > 0 ? [
			{ on: ".cs-modal-stacked .cs-heading-callout > *, .cs-modal-stacked .callout > *, .cs-modal-stacked .cm-line:not(.cs-heading-callout), .cs-modal-stacked .modal-button-container, .cs-modal-stacked .modal-header", style: { opacity: old } },
			{ on: ".cs-modal-stacked .callout", style: { transform: `translateY(${-RISE * climb}px)`, height: tall } },
		] : []),
		// The menu stays inside the frame, and leaves room for the hand beside its words.
		{ on: ".cs-wheel-menu", style: { marginLeft: -30 } },
		...(f > b(1.45) ? [{ on: ".cs-wheel-menu .menu-item", nth: 1, add: "selected" }] : []),
		...(f > NIGHT - 6 ? [{ on: '.cs-modal-stacked [aria-label="Show dark mode"]', add: "ob-hover" }] : []),
	];

	// The hand: Style, Gradient, the slider, the switch, the moon.
	const hand = along(f, [[b(0.35), { x: 1500, y: 1200 }], [b(1.05), see(STYLE)], [b(1.25), see(STYLE)], [b(1.6), see(GRADIENT)], [GRADED + 8, see(GRADIENT)], [HOLD - 4, rolled(knob(level))], [DROP, rolled(knob(level))], [SWITCH - 6, rolled(TOGGLE)], [SWITCH + 24, rolled(TOGGLE)], [NIGHT - 6, BUTTON], [NIGHT + 6, BUTTON], [NIGHT + 36, { x: 2060, y: 330 }]]);
	const clicks = [b(1.2), GRADED, SWITCH, NIGHT], press = Math.max(...clicks.map((c) => ramp(f, c - 5, 5) * (1 - ramp(f, c + 3, 10))), ramp(f, HOLD - 3, 5) * (1 - ramp(f, DROP - 4, 8)));

	// The night: a small moon first, then the lens.
	const big = ramp(f, b(8.8), b(1.1), ease.camera), glide = ramp(f, b(9.75), b(2.15), ease.inOut), shut = ramp(f, b(10.75), b(1.15), ease.inOut);
	const lens = { x: lerp(lerp(lerp(BUTTON.x, 1716, climb), 1063, big), SPOT.x, glide), y: lerp(lerp(lerp(BUTTON.y, 150, climb), 454, big), SPOT.y, glide) + drift(f, 4, 4) * (1 - shut), r: lerp(lerp(66 * pop(f, NIGHT, { damping: 13 }), 360, big), 0, shut) };
	const page = (theme: "light" | "dark") => (
		<Camera {...cam}>
			<At x={BAR.x - HEAD.x} y={BAR.y - HEAD.y}>
				<Window scene={scene("evening")} size={PAGE} theme={theme} radius={0} lights={false} shadow={0} patches={[{ on: ".markdown-source-view", style: { "--file-line-width": `${WIDTH}px` } as CSSProperties }, { on: ".inline-title", style: { visibility: "hidden" } },
					{ on: ".cs-heading-callout > *, .callout > *, .cm-line:not(.cs-heading-callout)", style: { opacity: fresh } }, { on: ".callout", style: { transform: `translateY(${RISE * (1 - climb)}px)`, height: tall } }, ...(theme === "light" ? tinted(level) : []), ...swept(1, INK[theme])]} />
			</At>
		</Camera>
	);
	return (
		<Stage>
			<style>{".film-switch:after{transform:translate3d(var(--film-knob),0,0)!important}"}</style>
			{note < 1 && (
				<Camera {...cam}>
					<At x={0} y={graded ? 0 : -LOWER}><Window scene={scene(graded ? "sunset" : open ? "sunset-style" : "sunset-solid")} patches={patches} /></At>
				</Camera>
			)}
			{shrink < 1 && <div style={{ position: "absolute", left: flood.x - flood.r, top: flood.y - flood.r, width: flood.r * 2, height: flood.r * 2, borderRadius: "50%", background: mix(colors.coral, BASE, ramp(f, 0, 24, ease.linear)) }} />}
			{note > 0 && <div style={{ position: "absolute", inset: 0, opacity: clamp(note * 1.6) }}>{page("light")}</div>}
			{f >= NIGHT && lens.r > 0.5 && <>
				<div style={{ position: "absolute", inset: 0, background: dark.bg, clipPath: `circle(${lens.r}px at ${lens.x}px ${lens.y}px)` }}>{page("dark")}</div>
				<div style={{ position: "absolute", left: lens.x - lens.r, top: lens.y - lens.r, width: lens.r * 2, height: lens.r * 2, borderRadius: "50%", boxShadow: `0 0 0 ${lens.r * 0.028}px #fff, 0 0 0 ${lens.r * 0.028 + 3}px ${dark.bg}, 0 20px 46px rgba(31,27,46,.22)`, display: "grid", placeItems: "center" }}>
					<div style={{ opacity: 1 - big * 3 }}><Icon name="moon" size={lens.r * 0.8} color="#fff" stroke={1.8} /></div>
				</div>
			</>}
			{f < NIGHT + 40 && <Cursor {...hand} kind="hand" size={104} press={press} />}
		</Stage>
	);
};
export const S07: React.FC = () => <Ready><Evening /></Ready>;
