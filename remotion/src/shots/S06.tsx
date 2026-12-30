import { useMemo, type CSSProperties } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { At, Camera, Stage, type Shot as Pose } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Window } from "../film/Window";
import { Icon } from "../lib/Icon";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene } from "../obsidian/library";
import { Obsidian, type Patch, type Scene } from "../obsidian/Obsidian";
import { blink } from "../obsidian/Take";
import { colors, film } from "../theme";
import { closing, Recipe } from "./Recipe";
import { HAIR, HELD } from "./S01";
import { blurOf, CARET } from "./S05";

/**
 * S06. "Making one takes seconds." The rush that began in S05 brakes: the real New callout window
 * stops with its name field under the caret. A name, a colour, an icon, Create. The window falls
 * away, and behind it the note has its callout already, teal and with the plane; and the plane
 * comes to life: it shakes its wings, draws back and takes off. The camera goes with it, to the next note, where a recipe waits for its first
 * line (Recipe.tsx). It never stops on the way.
 */
export const stills = { colors: 285, picker: 384, wings: 508, alive: 576, create: 724, recipe: 857 };

/** The window is less high than the one it was taken in, so that a dialog fills the frame. */
const SIZE: [number, number] = [1120, 700], NAME = "Travel";
const KEYS = [44, 57, 69, 84, 97, 111], LISTS = 156, OPEN = 198, CHOOSE = 298, TILE = 330, PLANE = 380, CONFIRM = 420, CREATE = 456, START = 534, AWAY = 582;
/** From here on Recipe.tsx counts its own frames. */
const RECIPE = 612;
/** The way in: the window comes up over the same page on which the sentence of S05 goes away, `far` pixels in `long` frames. S05 shows the first 22 of them. */
export const RUSH = { from: -22, long: 50, far: 1240 };
export const rushed = (f: number) => ramp(f, RUSH.from, RUSH.long, ease.camera);
const SHADOW = "0 0 0 .5px rgba(31,27,46,.12), 0 4px 30px rgba(31,27,46,.04), 0 16px 90px rgba(31,27,46,.06)";

// The names of the list with their colours, and where each row begins in it.
const ROWS: [string, number][] = [[colors.blue, 59], [colors.cyan, 83.9], [colors.green, 108.7], [colors.orange, 133.6], [colors.red, 158.5], [colors.purple, 183.4], [colors.gray, 208.3], [colors.coral, 272.2], [colors.yellow, 297.1], [colors.teal, 322]];
const LIST = 329.3, LIST_END = 153;
/** The plane's place among the icons on screen, eleven to a row, and in the window. */
const SEEN = 38, PLANE_AT = { x: 562, y: 366 };
/** When the hand crosses from one row into the next: it comes in from the side at Red, and each colour is lit for ten frames or more. */
const HOVER = OPEN + 24, CROSS: [number, number][] = [[0, 158.5], [11, 183.4], [22, 208.3], [34, 272.2], [45, 297.1], [56, 322], [66, 334]];

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The colour of a callout, the way the app sets it. */
const paint = (rgb: number[]) => ({ "--callout-color": `rgb(${rgb.join(",")})`, "--cs-accent": `rgb(${rgb.join(",")})`, "--cs-color-rgb": rgb.join(", ") }) as CSSProperties;

const parse = (s: Scene) => new DOMParser().parseFromString(`<body>${s.html}</body>`, "text/html");
/** The scenes were taken over the note "Launch plan". Here the note behind the window is Lisbon, with the callout that is being made. */
const overLisbon = (name: string): Scene => {
	const s = scene(name), page = parse(s), note = parse(scene("desk-lisbon-special")), text = ".workspace-leaf.mod-active .cm-content";
	page.querySelector(text)!.innerHTML = note.querySelector(text)!.innerHTML;
	for (const on of [".workspace-tab-header.mod-active .workspace-tab-header-inner-title", ".workspace-leaf.mod-active .inline-title", ".workspace-leaf.mod-active .view-header-title"]) page.querySelector(on)!.textContent = "Lisbon";
	page.querySelector(".workspace-leaf.mod-active .view-header-breadcrumb")!.textContent = "Travel";
	page.querySelector(".nav-file-title.is-active")!.classList.remove("is-active");
	page.querySelector('.nav-file-title[data-path="Travel/Lisbon.md"]')!.classList.add("is-active");
	page.querySelectorAll(".plugin-word-count .status-bar-item-segment").forEach((el, i) => { el.textContent = ["30 words", "148 characters"][i]; });
	return { ...s, html: page.body.innerHTML };
};

const widths = new Map<string, number>();
/** How wide a text is in one of the app's fields. */
const wide = (text: string) => {
	if (!widths.has(text)) { const ink = document.createElement("canvas").getContext("2d")!; ink.font = '400 13px "Inter Variable"'; widths.set(text, ink.measureText(text).width); }
	return widths.get(text)!;
};

/** From one pose to another, so that a point of the page glides straight through the frame. (Turned by a hair, so that text which moves is not rounded to whole pixels.) */
const glide = (from: Pose, to: Pose, on: { x: number; y: number }, t: number): Pose => {
	const zoom = Math.exp(lerp(Math.log(from.zoom), Math.log(to.zoom), t)), at = (k: "x" | "y") => on[k] - lerp((on[k] - from[k]) * from.zoom, (on[k] - to[k]) * to.zoom, t) / zoom;
	return { x: at("x"), y: at("y"), zoom, rotate: HAIR };
};

// The field's text begins at `x`; `y` is its middle. And the callout in the note, which keeps the note's `EDGE` around it when it is cut out.
const EDGE = 32, FIELD = { x: 608, y: 135.3, high: 15.5 }, CALL = { x: 332, y: 209.8, w: 700, narrow: 260, h: 44.8 }, ICON = { x: CALL.x + 32, y: CALL.y + 22.2 };
const POSES: Record<"name" | "list" | "picker" | "create" | "alone", Pose> = {
	name: { x: 742.5, y: 164, zoom: 5.6 },
	list: { x: 560, y: 339.5, zoom: 2.14 },
	picker: { x: 560, y: 402, zoom: 2.14 },
	create: { x: 560, y: 424, zoom: 2.14 },
	alone: { x: CALL.x + CALL.narrow / 2, y: ICON.y - 284 / 6, zoom: 6 },
};

// The flight, in the frame as it stands at `alive`: from the icon's place along the callout, and up.
type Dot = [number, number];
const SEAT: Dot = [960 + (ICON.x - POSES.alone.x) * 6, 540 + (ICON.y - POSES.alone.y) * 6];
const FLIGHT: [Dot, Dot, Dot, Dot][] = [
	[SEAT, [SEAT[0] + 110, SEAT[1] - 110], [560, 640], [700, 590]],
	[[700, 590], [868, 530], [960, 470], [950, 366]],
	[[950, 366], [942, 284], [880, 238], [808, 240]],
	[[808, 240], [726, 242], [672, 304], [682, 384]],
	[[682, 384], [698, 512], [860, 580], [1010, 574]],
	[[1010, 574], [1190, 566], [1320, 420], [1450, 290]],
	[[1450, 290], [1690, 50], [1850, -330], [1860, -1500]],
];
const TRACK = FLIGHT.flatMap(([p, q, r, s], k) => Array.from({ length: 80 }, (_, i) => { const t = (i + (k ? 1 : 0)) / 80, u = 1 - t; return [0, 1].map((n) => u ** 3 * p[n] + 3 * u * u * t * q[n] + 3 * u * t * t * r[n] + t ** 3 * s[n]) as Dot; }));
const MILES = TRACK.reduce<number[]>((all, p, i) => [...all, i ? all[i - 1] + Math.hypot(p[0] - TRACK[i - 1][0], p[1] - TRACK[i - 1][1]) : 0], []);
const LONG = MILES[MILES.length - 1], UP = MILES[480];
const spot = (s: number): Dot => {
	if (s < 0) return [SEAT[0] + s * Math.SQRT1_2, SEAT[1] - s * Math.SQRT1_2];
	const i = clamp(MILES.findIndex((m) => m >= s), 1, MILES.length - 1) || MILES.length - 1, t = clamp((s - MILES[i - 1]) / (MILES[i] - MILES[i - 1]));
	return [lerp(TRACK[i - 1][0], TRACK[i][0], t), lerp(TRACK[i - 1][1], TRACK[i][1], t)];
};
const PACE = Easing.bezier(0.35, 0.05, 0.75, 0.62), LAND = 630;
/** The trail goes the way it came: its oldest end fades first, over `FADE` pixels, and that end runs after the plane until it has left the frame at the top. */
const FADE = 170, ENDS = { from: 566, long: 132 }, CHASE = Easing.bezier(0.3, 0.14, 0.52, 0.8);
/** As soon as the callout stands there, the plane wakes up: it grows a little and rocks its wings. Then it draws back, and comes out of that with the speed it starts with. */
const WAKE = 20, STIR = 15, SPEED = ((0.05 / 0.35) * LONG) / (LAND - START);
/** How far the camera goes with the plane, to where the note with the recipe stands. */
const NEXT = { x: 1640, y: -900 };

/** Of the whole window only the note's name and the line under it. */
const WORDS: Patch[] = [
	{ on: ".app-container", style: { visibility: "hidden" } },
	{ on: ".modal-container", style: { display: "none" } },
	{ on: ".workspace-leaf.mod-active .inline-title, .workspace-leaf.mod-active .cm-content > .cm-line", style: (_: number, el: HTMLElement) => (el.matches(".inline-title") || el.textContent!.startsWith("Four days") ? { visibility: "visible" } : null) },
];

/** Everything but the page it stands on. S05 shows it too, before its first frame: `f` is less than 0 then. */
export const Making: React.FC<{ f: number }> = ({ f }) => {
	const scenes = useMemo(() => Object.fromEntries(["create-empty", "create-name", "create-teal-hover", "create-teal", "picker-plane", "create-done"].map((n) => [n, overLisbon(n)])), []);
	// The icons the way the list has them, scrolled to where the plane stands in the middle.
	const grid = useMemo(() => { const cells = [...parse(scene("picker")).querySelectorAll(".icon-picker-cell")], at = cells.findIndex((e) => e.getAttribute("aria-label") === "lucide-plane"); return cells.slice(at - SEEN).map((e) => e.outerHTML).join(""); }, []);

	const typed = KEYS.filter((k) => k <= f).length, name = NAME.slice(0, typed);
	const picking = f >= TILE + 3 && f < CONFIRM + 12, listing = f >= OPEN + 2 && f < CHOOSE + 4;
	const now = !typed ? "create-empty" : f < OPEN + 2 ? "create-name" : listing ? "create-teal-hover" : f < TILE + 3 ? "create-teal" : picking ? "picker-plane" : "create-done";

	// The dialog's own scrolling, the list's, and the hand running down its rows.
	const scroll = 110 * ramp(f, LISTS + 2, 36, ease.inOut) + 85 * ramp(f, OPEN + 8, 60, ease.camera);
	const way = interpolate(f - HOVER, CROSS.map(([t]) => t), CROSS.map(([, y]) => y), { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), rolled = LIST_END * ramp(way, 200, 126, ease.linear);
	const row = f < HOVER ? 0 : ROWS.findLastIndex(([, y]) => way >= y), hue = channels(ROWS[f < OPEN ? 0 : row][0]);

	// The camera: at the name, to the list, to the picker, and to the callout by itself.
	const near = ramp(f, LISTS, 50, ease.camera), low = ramp(f, CHOOSE + 18, 38, ease.camera), last = ramp(f, CONFIRM + 4, 24, ease.camera), home = ramp(f, CREATE + 5, START - STIR - WAKE - CREATE - 5, ease.camera);
	const cam = f < CHOOSE + 16 ? glide(POSES.name, POSES.list, FIELD, near) : f < CONFIRM ? glide(POSES.list, POSES.picker, { x: 560, y: 380 }, low) : f < CREATE ? glide(POSES.picker, POSES.create, { x: 560, y: 380 }, last) : glide(POSES.create, POSES.alone, ICON, home);
	const see = (x: number, y: number) => ({ x: 960 + (x - cam.x) * cam.zoom, y: 540 + (y - cam.y) * cam.zoom });

	// From the button the hand goes around the open list and comes in from the side, so that it touches no other row.
	const hand = (() => {
		const stops: [number, number, number, number][] = [
			[1010, 640, 0, 1], [842, 312 - scroll, LISTS + 4, 34], [775, LIST - scroll + way - rolled, HOVER - 1, 1], [868, 398 - scroll, CHOOSE + 6, 21],
			[PLANE_AT.x, PLANE_AT.y, TILE + 13, 32], [792, 618, PLANE + 8, 28], [852, 618, CONFIRM + 12, 18],
		];
		const u = ramp(f, OPEN + 3, HOVER - OPEN - 3, ease.linear), around = u > 0 && u < 1;
		const p = around ? { x: lerp(lerp(842, 915, ease.soft(clamp(u / 0.45))), 775, ease.inOut(clamp((u - 0.62) / 0.38))), y: lerp(312, LIST + way, ease.inOut(clamp(u / 0.72))) - scroll } : stops.slice(1).reduce((at, [x, y, from, long]) => { const t = ramp(f, from, long, ease.camera); return { x: lerp(at.x, x, t), y: lerp(at.y, y, t) }; }, { x: stops[0][0], y: stops[0][1] });
		const down = [OPEN, CHOOSE, TILE, PLANE, CONFIRM, CREATE].reduce((most, at) => Math.max(most, ramp(f, at - 5, 5) * (1 - ramp(f, at + 2, 10))), 0);
		return { ...see(p.x, p.y), press: down };
	})();
	const scrolled = (by: number) => ({ attrs: { "data-scroll-top": String(Math.floor(by)) }, run: (el: HTMLElement) => { el.scrollTop = Math.floor(by); }, style: { transform: `translateY(${Math.floor(by) - by}px)` } });
	const push = (at: number) => 1 - 0.05 * ramp(f, at - 4, 4, ease.soft) * (1 - ramp(f, at + 2, 8));

	const opened = ramp(f, OPEN + 1, 9), come = pop(f, TILE + 2, { damping: 22, stiffness: 260 }), go = ramp(f, CONFIRM + 2, 10, ease.in), fresh = pop(f, CONFIRM + 14, { damping: 11, stiffness: 230 });
	const dialog: Patch[] = [
		HELD,
		// An area only scrolls by whole pixels: the rest of the way it is moved.
		{ on: ".callout-studio-editor", ...scrolled(scroll) },
		{ on: '.modal [data-callout="new-callout-preview"]', style: paint(f < CHOOSE + 4 ? hue : channels(colors.teal)) },
		{ on: ".callout-studio-adjust-col", style: { opacity: lerp(1, 0.3, near) } },
		{ on: ".modal .setting-item:not(.setting-item-heading) .setting-item-info", style: { opacity: lerp(1, 0.45, near) } },
		...(typed && typed < NAME.length ? [{ on: ".modal .cs-heading-title, .modal .cs-callout-payload, .modal .callout-title-inner", text: name }, { on: ".cs-tag-chip-text", text: name.toLowerCase() }] : []),
		...(typed ? [{ on: ".modal .cs-text-control", nth: 0, attrs: { value: name } }] : []),
		...(f < OPEN ? [{ on: ".modal .cs-text-control", nth: 0, add: "ob-focus" }] : []),
		...(listing ? [
			{ on: ".cs-combobox-popup:not(.cs-combobox-popup-hidden)", style: { clipPath: opened < 1 ? `inset(-30px -30px ${100 * (1 - opened)}% -30px round 0 0 8px 8px)` : "none" } },
			{ on: ".cs-combobox-popup:not(.cs-combobox-popup-hidden) .cs-combobox-menu", ...scrolled(rolled) },
			{ on: ".cs-combobox-popup:not(.cs-combobox-popup-hidden) .cs-combobox-option", remove: "is-active" },
			{ on: ".cs-combobox-popup:not(.cs-combobox-popup-hidden) .cs-combobox-option", nth: row, add: "is-active" },
		] : []),
		...(f >= CHOOSE + 6 && f < TILE + 3 ? [{ on: ".cs-icon-tile", style: { transform: `scale(${push(TILE)})`, borderColor: "var(--background-modifier-border-hover)" } }] : []),
		...(picking ? [
			// The icon window grows out of the icon's button and goes back into it. It is solid all the way: no text through text.
			{ on: ".cs-modal-stacked .modal", style: { transformOrigin: "585px 154px", transform: `rotate(0.001deg) scale(${Math.max(0.05, lerp(0.05, 1, come) * (1 - 0.95 * go))})` } },
			{ on: ".cs-modal-stacked .modal-bg", style: { opacity: 0.85 * Math.min(1, come) * (1 - go) } },
			{ on: ".icon-picker-search-input", attrs: { value: "" } },
			{ on: ".icon-picker-grid", html: grid },
			...(f >= PLANE + 1 ? [{ on: ".icon-picker-cell.is-selected", remove: "is-selected" }, { on: ".icon-picker-cell", nth: SEEN, add: "is-selected" }, { on: ".icon-picker-preview-label", text: "Lucide: lucide-plane" }] : f > PLANE - 14 ? [{ on: ".icon-picker-cell", nth: SEEN, add: "ob-hover" }] : []),
			{ on: ".icon-picker-footer .mod-cta", style: { transform: `scale(${push(CONFIRM)})` }, ...(f > CONFIRM - 12 ? { add: "ob-hover" } : {}) },
		] : []),
		...(now === "create-done" ? [
			{ on: '.modal [data-callout="new-callout-preview"] .lucide-plane', style: { transform: `scale(${lerp(0.2, 1, fresh)})` } },
			{ on: ".modal .mod-cta", style: { transform: `scale(${push(CREATE)})` }, ...(f > CREATE - 12 ? { add: "ob-hover" } : {}) },
		] : []),
	];
	// While the dialog is up, nothing of the note sticks out beside it: one even ground, and a wide, faint shadow.
	const quietly: Patch[] = [{ on: ".workspace-ribbon, .mod-left-split", style: { opacity: 0 } }];
	// The window comes over the white page of S05. Its own ground follows when it covers the frame.
	const landed = RUSH.from + RUSH.long, settled = ramp(f, landed, 30, ease.linear);
	const alone: Patch[] = [{ on: ".app-container", style: { opacity: 0 } }, ...(settled < 1 ? [{ on: ".modal-bg", style: { opacity: 0.85 * settled } }] : []), { on: ".modal-container:not(.cs-modal-stacked) > .modal", style: { boxShadow: SHADOW } }];
	const caret = f < LISTS + 4 ? { x: FIELD.x + wide(name) + (typed ? 0.8 : 0), y: FIELD.y - scroll, lit: blink(f, typed ? KEYS[typed - 1] : landed) }
		: listing ? { x: 696.8, y: LIST + 18 - scroll, lit: blink(f, OPEN) } : null;
	// The rush: the window comes up, and the caret goes in one line from behind the sentence of S05 to where the field will stand.
	const below = RUSH.far * (1 - rushed(f)), blur = blurOf(RUSH.far * (rushed(f + 0.5) - rushed(f - 0.5)));
	const glided = (n: number) => ramp(n, RUSH.from + 5, 36, ease.camera);
	const pen = (() => {
		if (!caret) return null;
		const t = glided(f), { x, y } = see(caret.x, caret.y);
		return { fast: (CARET.x - x) * (glided(f) - glided(f - 1)), x: lerp(CARET.x, x, t), y: lerp(CARET.y, y, t), wide: lerp(CARET.wide, 1.5 * cam.zoom, t), high: lerp(CARET.high, FIELD.high * cam.zoom, t), lit: caret.lit };
	})();

	// Create: the dialog drops out of the frame, the app dissolves, and the callout keeps its place.
	const made = f >= CREATE + 5, fall = f - CREATE - 5, drop = made ? 1.15 * Math.max(0, fall - 3) ** 2 : 0, quiet = ramp(f, CREATE + 16, 25, ease.soft), back = ramp(f, CREATE + 5, 10, ease.linear);
	const card = useMemo(() => cut({ ...overLisbon("create-done"), view: SIZE }, ".workspace-leaf.mod-active .callout", { h: 110 }), []);
	const box = lerp(CALL.w, CALL.narrow, home);

	// The plane: one flight at one pace, that only gets faster at the end. The camera follows it to the recipe and is still moving when the plane is gone.
	const stir = clamp((f - START + STIR) / STIR), flown = f < START ? SPEED * STIR * (stir ** 3 - stir ** 2) : LONG * ramp(f, START, LAND - START, PACE), flying = f >= START - STIR - WAKE;
	const [px, py] = spot(flown), [ax, ay] = spot(Math.max(0, flown - 30)), [cx, cy] = spot(flown + 30), lift = ramp(flown, 0, UP * 0.92, ease.inOut), far = ramp(flown, UP + 200, LONG - UP - 600, ease.linear);
	const wake = clamp((f - START + STIR + WAKE) / WAKE), alive = Math.sin(Math.PI * wake);
	const plane = { size: lerp(lerp(96, 520, lift), 330, far) * (1 + 0.2 * alive), turn: flown > 0 ? (Math.atan2(cy - ay, cx - ax) * 180) / Math.PI + 45 : 13 * alive * Math.sin(3 * Math.PI * wake) };
	const gone = lerp(-FADE, LONG, ramp(f, ENDS.from, ENDS.long, CHASE)), pan = ramp(f, AWAY, 62, ease.inOut), recipe = f - RECIPE;
	// The rhythm of the dashes leaves a gap where the trail crosses itself.
	const dashes = Array.from({ length: 70 }, (_, i) => 33.9 + i * 51.69).filter((s) => s + 26 > gone && s + 26 < flown - plane.size * 0.56);

	return (
		<>
			<svg width={0} height={0} style={{ position: "absolute" }}><filter id="coming" x="-2%" y="-10%" width="104%" height="120%"><feGaussianBlur stdDeviation={`0 ${blur}`} /></filter></svg>
			{!made && <div style={{ position: "absolute", inset: 0, filter: blur > 0.3 ? "url(#coming)" : undefined }}><Camera {...cam} y={cam.y - below / cam.zoom}><Window scene={scenes[now]} size={SIZE} shadow={f < landed ? 0 : 1} patches={[...alone, ...dialog]} /></Camera></div>}
			{/* In the frame's own pixels: inside the camera the browser would round it to whole pixels of the app. */}
			{!made && pen && pen.fast > 1 && <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${pen.x}px, ${pen.y - pen.high / 2}px) rotate(0.01deg)`, width: pen.fast, height: pen.high, background: `linear-gradient(90deg, ${film.accent}, transparent)`, opacity: 0.2 }} />}
			{!made && pen && <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${pen.x - pen.wide / 2}px, ${pen.y - pen.high / 2}px) rotate(0.01deg)`, width: pen.wide, height: pen.high, borderRadius: pen.wide, background: film.accent, opacity: pen.lit }} />}

			<div style={{ position: "absolute", inset: 0, transform: `translate(${-NEXT.x * pan}px, ${-NEXT.y * pan}px)` }}>
				{made && quiet < 1 && (
					<div style={{ opacity: back * (1 - quiet) }}><Camera {...cam}><Window scene={scenes["create-done"]} size={SIZE} patches={[...quietly, { on: ".modal-container", style: { display: "none" } }, { on: ".workspace-leaf.mod-active .cm-callout", style: { visibility: "hidden" } }]} /></Camera></div>
				)}
				{/* The note's name and its line stay, and leave the frame with everything else when the camera goes after the plane. */}
				{made && quiet > 0 && pan < 1 && <Camera {...cam}><Obsidian scene={{ ...scenes["create-done"], w: SIZE[0], h: SIZE[1], view: SIZE }} background="none" patches={WORDS} /></Camera>}
				{made && pan < 1 && (
					<Camera {...cam}>
						<div style={{ position: "absolute", left: CALL.x, top: CALL.y, width: box, height: CALL.h, borderRadius: 4, background: "#fff", opacity: back }} />
						<At x={CALL.x - EDGE} y={CALL.y - EDGE} opacity={back}>
							<Obsidian scene={{ ...card, w: box + 2 * EDGE }} background="none" patches={[{ on: ".callout", style: { ...paint(channels(colors.teal)), width: box, boxSizing: "border-box" } }, { on: ".callout-icon svg", style: { opacity: flying ? 0 : 1 } }]} />
						</At>
					</Camera>
				)}
				{/* Under the trail: the white of the note runs on over the page while the last of the trail is still leaving. */}
				{pan > 0 && <div style={{ position: "absolute", left: NEXT.x, top: NEXT.y, width: 1920, height: 1080 }}><Recipe f={recipe} /></div>}
				{f >= START && f < ENDS.from + ENDS.long && (
					<svg width={1920} height={1080} style={{ position: "absolute", overflow: "visible" }} opacity={0.62} fill="none" stroke={colors.teal} strokeLinecap="round" strokeLinejoin="round">
						{dashes.map((s) => <path key={s} d={[0, 9, 18, 26].map((d, i) => `${i ? "L" : "M"}${spot(s + d).map((n) => n.toFixed(1)).join(" ")}`).join("")} strokeWidth={lerp(8, 15, clamp(s / UP))} opacity={clamp((s + 26 - gone) / FADE)} />)}
					</svg>
				)}
				{flying && <Icon name="plane" size={plane.size} color={colors.teal} fill={`rgba(255,255,255,${ramp(f, START, 10, ease.linear)})`} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${px - plane.size / 2}px, ${py - plane.size / 2}px) rotate(${plane.turn}deg)` }} />}
			</div>
			{made && drop < 900 && (
				<Camera {...glide(POSES.create, POSES.alone, ICON, home * 0.25)}>
					<Obsidian scene={{ ...scenes["create-done"], w: SIZE[0], h: SIZE[1], view: SIZE }} background="none" patches={[...dialog, ...alone, { on: ".modal-bg", style: { opacity: 0.85 * (1 - ramp(f, CREATE + 5, 12, ease.soft)) } }, { on: ".modal", style: { transformOrigin: "82% 90%", transform: `translateY(${drop}px) rotate(${-0.012 * drop}deg)` } }]} />
				</Camera>
			)}
			{f > LISTS + 4 && <Cursor {...hand} kind="hand" size={104} opacity={1 - ramp(f, CREATE + 6, 10, ease.soft)} />}
		</>
	);
};

const Shot: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<Stage dots={1 - closing(f - RECIPE)}>
			{/* The white page of S05, until the window covers it. */}
			{f < 60 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 1 - ramp(f, 30, 30, ease.linear) }} />}
			<Making f={f} />
		</Stage>
	);
};
export const S06: React.FC = () => <Ready><Shot /></Ready>;
