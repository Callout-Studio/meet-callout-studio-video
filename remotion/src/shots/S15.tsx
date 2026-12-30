import type { CSSProperties, ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Window, windowShadow } from "../film/Window";
import { clamp, drift, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { scene } from "../obsidian/library";
import { Obsidian, type Patch, type Scene } from "../obsidian/Obsidian";
import { film, tint } from "../theme";

/**
 * S15. Somebody made the whole note orange. The app's window with the versions comes up over it,
 * smaller than the frame, so that the orange stays in sight all around. Restore is pressed on
 * yesterday's entry and the window drops away. Only now a clock comes, on a white card with the
 * day and the time, and its long hand grows out of the card and over the note. Hand and line are
 * one: in one whole turn the time goes back to "Yesterday, 5:18 PM", and what the line has passed
 * wears its first colours and icons again. The clock leaves, the camera goes back, and the note
 * stands in the window S16 needs.
 */
const AT = { list: 1, restore: 66, drop: 69, clock: 83, line: 94, sweep: 108, leave: 222, home: 226 };
export const stills = { versions: 58, back: 165 };

// ---- The note -------------------------------------------------------------------------
/** Launch plan with its file list closed, exactly the window S16 begins with. `note` puts the text of another scene in. */
const cache = new Map<string, Scene>();
const plan = (note?: string): Scene => {
	const ready = cache.get(note ?? ""); if (ready) return ready;
	const page = (name: string) => new DOMParser().parseFromString(`<body>${scene(name).html}</body>`, "text/html");
	const doc = page("publish"), q = (on: string) => doc.querySelector(on)!, left = q(".mod-left-split"), tabs = q(".mod-root .workspace-tabs");
	q(".workspace").classList.remove("is-primary-sidedock-open", "is-left-sidedock-open");
	tabs.classList.add("mod-top-left-space");
	tabs.querySelector(".workspace-tab-header-container")!.prepend(left.querySelector(".sidebar-toggle-button")!);
	left.classList.add("is-sidedock-collapsed"); left.setAttribute("style", "width:0;display:none");
	if (note) q(".mod-root .cm-content").replaceWith(page(note).querySelector(".mod-root .cm-content")!);
	const s = scene("publish"), made = { ...s, cls: s.cls.replace("show-ribbon ", ""), html: doc.body.innerHTML };
	cache.set(note ?? "", made);
	return made;
};

/** The window S15 ends with and S16 lives in, in the app's pixels, and how close the camera is to it. */
export const PAGE = { w: 909, h: 466, zoom: 2 };
/** The column of the note in it: its left edge, its width, and how far it is scrolled. */
export const COLUMN = { x: 202, w: 505, roll: 263 };
/** Behind the clock the window is higher and the column wider than the frame, so that only the note is seen. */
const NEAR = { y: 465.6, zoom: 2.15, h: 760, x: 44, w: 820 };
/**
 * The note, from behind the clock (0) to its window (1). The app lays it out once, the large way;
 * the rest is moved and cut, because boxes that are laid out anew in every frame hop from pixel to pixel.
 * A hair of a turn, never seen, lets its letters move evenly too.
 */
export const Sheet: React.FC<{ look: "now" | "first"; home?: number; clip?: string; shadow?: number; patches?: Patch[]; children?: ReactNode }> = ({ look, home = 0, clip, shadow = 1, patches = [], children }) => {
	const at = (a: number, z: number) => lerp(a, z, home), h = at(NEAR.h, PAGE.h), narrow = NEAR.w - at(NEAR.w, COLUMN.w);
	const own: Patch[] = [
		{ on: ".app-container", style: { "--file-line-width": `${NEAR.w}px` } as CSSProperties },
		{ on: ".mod-root .cm-sizer", style: { marginLeft: NEAR.x - 32, marginRight: 0, width: NEAR.w, transform: `translate(${at(0, COLUMN.x - NEAR.x)}px, ${at(0, -COLUMN.roll)}px) rotate(0.015deg)` } },
		...(narrow ? [{ on: ".callout, .cs-heading-callout", style: { clipPath: `inset(0 ${narrow}px 0 0 round 0 4px 4px 0)` } }] : []),
		{ on: ".mod-right-split", style: { width: 0 } },
		{ on: ".mod-right-split > .workspace-tabs", style: { minWidth: 340 } },
		{ on: ".mod-root .workspace-tab-header-container", style: { paddingRight: 46 } },
		{ on: ".cs-fold-arrow", style: { opacity: at(0.7, 1) } },
		{ on: ".status-bar", style: { opacity: clamp((home - 0.7) / 0.3), transform: `translateY(${h - NEAR.h}px)` } },
	];
	return (
		<div style={{ position: "absolute", inset: 0, clipPath: clip }}>
			<Camera x={PAGE.w / 2} y={at(NEAR.y, PAGE.h / 2)} zoom={at(NEAR.zoom, PAGE.zoom)} rotate={0.01}>
				{shadow > 0 && <div style={{ position: "absolute", width: PAGE.w, height: PAGE.h, borderRadius: 11, boxShadow: windowShadow(shadow * at(0.55, 1)), transformOrigin: "0 0", transform: `scaleY(${h / PAGE.h})` }} />}
				<div style={{ position: "absolute", clipPath: `inset(0 0 ${NEAR.h - h}px 0 round 11px)` }}>
					<Window scene={plan(look === "now" ? "look-now" : undefined)} className={look === "now" ? "look-now" : ""} size={[PAGE.w, NEAR.h]} patches={[...own, ...patches]} radius={0} shadow={0}>{children}</Window>
				</div>
			</Camera>
		</div>
	);
};

// ---- The clock ------------------------------------------------------------------------
/** Where the hands turn, in the frame: the note's words are on the left, the card with the clock is on the right. */
const HUB = { x: 1420, y: 596 };
export const LINE = 6;
/** The same point of the note, once the camera is back at the window. */
const FAR = { x: 960 + ((HUB.x - 960) * PAGE.zoom) / NEAR.zoom, y: 540 + (NEAR.y + (HUB.y - 540) / NEAR.zoom - COLUMN.roll - PAGE.h / 2) * PAGE.zoom };
/** How large the dial on the card is. */
const DIAL = 232;
/** A line of the clock that points to `turn` degrees, from `from` to `to` pixels away from the middle. */
const Ray: React.FC<{ turn: number; from?: number; to: number; w: number; color?: string }> = ({ turn, from = 0, to, w, color = film.accent }) => (
	<div style={{ position: "absolute", left: -w / 2, top: -to, width: w, height: to - from, borderRadius: w / 2, background: color, transformOrigin: `50% ${to}px`, transform: `rotate(${turn}deg)` }} />
);
/**
 * The clock's long hand on the note, behind the card: from the middle of the clock to beyond the
 * edge of the frame. `long` is how much of it is out, and `from` leaves a faint line where it set out.
 */
const Hand: React.FC<{ x: number; y: number; turn: number; long: number; from?: boolean }> = ({ x, y, turn, long, from }) => (
	<div style={{ position: "absolute", inset: 0, mixBlendMode: "multiply" }}>
		<div style={{ position: "absolute", left: x, top: y }}>
			{from && <Ray turn={LONG} to={2600} w={4} color={tint(film.accent, 0.5)} />}
			<Ray turn={turn} to={long < 1 ? 1000 * long : 2600} w={LINE} />
		</div>
	</div>
);
/** The middle of the clock, where the hands are fixed. */
const Knob: React.FC = () => <div style={{ position: "absolute", left: -17, top: -17, width: 34, height: 34, borderRadius: 17, background: film.accent }} />;
/** The dial: twelve ticks and two hands, around the point where it is placed. */
const Dial: React.FC<{ long: number; short: number }> = ({ long, short }) => (
	<>
		{Array.from({ length: 12 }, (_, i) => <Ray key={i} turn={i * 30} from={DIAL - (i % 3 ? 20 : 36)} to={DIAL} w={i % 3 ? 5 : 8} color={tint(film.accent, 0.6)} />)}
		<Ray turn={long} to={DIAL - 48} w={10} />
		<Ray turn={short} to={122} w={16} />
		<Knob />
	</>
);
/** The part of the frame the hand has passed, turning back from where it set out. */
const pie = (x: number, y: number, turned: number) => {
	const n = Math.max(2, Math.ceil(turned / 20)), at = (i: number) => ((LONG - (turned * i) / n) * Math.PI) / 180;
	return `polygon(${x}px ${y}px, ${Array.from({ length: n + 1 }, (_, i) => `${x + Math.sin(at(i)) * 2600}px ${y - Math.cos(at(i)) * 2600}px`).join(", ")})`;
};

/**
 * The time, in minutes from yesterday's midnight: from 11:18 this morning back to the version of 5:18 PM.
 * Both are 18 minutes past, so one whole turn brings the long hand from the one to the other.
 */
const NOW = 24 * 60 + 11 * 60 + 18, THEN = 17 * 60 + 18;
/** Where the long hand sets out and arrives, in degrees from twelve, and the way of the short one from eleven to five. */
const LONG = 108, SHORT = { from: 339, to: 159 };
const says = (t: number) => { const m = Math.round(t), h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
/** Where the time stands on its card, and what the card leaves around it: left and right, above, below. */
const DIGITS = { x: HUB.x, y: 244, size: 132 }, ROOM = { x: 44, top: 144, bottom: 634 };
/**
 * The clock with its day and time, on a white card. `turn` takes it back from now (0) to the
 * version (1), and `slide` brings "Yesterday," in place of "Today,".
 */
const Time: React.FC<{ turn?: number; slide?: number }> = ({ turn = 0, slide = 0 }) => {
	// Both the first and the last time stand in the middle; between them the right end moves evenly, so a missing digit does not shake the rest.
	const half = lerp(286, 242, turn), box = { left: DIGITS.x - 286 - ROOM.x, top: DIGITS.y - ROOM.top, width: 2 * (286 + ROOM.x), height: ROOM.top + ROOM.bottom };
	const days: CSSProperties = { position: "absolute", left: 0, right: 0, textAlign: "center", fontSize: 44, lineHeight: "56px", fontWeight: 500, letterSpacing: "-.02em", color: film.muted, whiteSpace: "nowrap" };
	return (
		<>
			<div style={{ position: "absolute", ...box, borderRadius: 34, overflow: "hidden", background: "#fff", boxShadow: "0 0 0 1px rgba(31,27,46,.08), 0 16px 50px rgba(31,27,46,.18)" }}>
				<div style={{ position: "absolute", left: 0, right: 0, top: 18, height: 56, overflow: "hidden", WebkitMaskImage: "linear-gradient(transparent, #000 24%, #000 76%, transparent)" }}>
					<div style={{ ...days, top: 56 * slide }}>Today,</div>
					<div style={{ ...days, top: -56 * (1 - slide) }}>Yesterday,</div>
				</div>
				<div style={{ position: "absolute", left: "50%", top: HUB.y - DIGITS.y + ROOM.top }}><Dial long={LONG - 360 * turn} short={lerp(SHORT.from, SHORT.to, turn)} /></div>
			</div>
			<div style={{ position: "absolute", left: DIGITS.x + half, top: DIGITS.y, transform: "translate(-100%, -50%)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontSize: DIGITS.size, fontWeight: 650, letterSpacing: "-.045em", color: film.ink }}>{says(lerp(NOW, THEN, turn))}</div>
		</>
	);
};

// ---- The app's list of versions, laid out by the app for a smaller screen ---------------------
/** The window in the app's pixels, how large it stands in the frame, and how far its list is scrolled. */
const LIST = { w: 600, h: 362, zoom: 2.4, roll: 236 };
const VERSIONS: Scene = { ...scene("versions"), w: LIST.w, h: LIST.h, view: [LIST.w, LIST.h] };
/** The entry of 5:18 PM, and its Restore button in the window. */
const ROW = 2, BUTTON = { x: 519, y: 218 };
const tap = (f: number, at: number) => ramp(f, at - 5, 5) * (1 - ramp(f, at + 3, 11));

/** One turn of the hand, in degrees, `n` frames after it set out: it starts softly, goes evenly over the words, and comes to rest slowly. */
const ROUND = 110, SOON = 18, LATE = 44;
const round = (n: number) => {
	const soft = (x: number) => x ** 3 - x ** 4 / 2, pace = 360 / (ROUND - (SOON + LATE) / 2);
	if (n <= 0 || n >= ROUND) return n <= 0 ? 0 : 360;
	return n < SOON ? pace * SOON * soft(n / SOON) : n < ROUND - LATE ? pace * (n - SOON / 2) : 360 - pace * LATE * soft((ROUND - n) / LATE);
};
/** How far the hand has turned when it is over an icon of the note, in the order they stand there. An icon hops when it is changed. */
const PASSED = { ".callout-icon": [175, 200], ".cs-callout-icon": [0, 192, 214, 224] };
const hop = (f: number, turned: number) => Math.sin(Math.PI * clamp((f - AT.sweep - SOON / 2 - turned / (360 / (ROUND - (SOON + LATE) / 2))) / 20));
const hopping = (f: number): Patch[] => Object.entries(PASSED).map(([on, at]) => ({ on, style: (i) => { const up = at[i] ? hop(f, at[i]) : 0; return up > 0.001 ? { scale: 1 + 0.3 * up, rotate: `${-10 * up}deg` } : null; } }));

const Shot: React.FC = () => {
	const f = useCurrentFrame();

	// After Restore the clock comes, its long hand grows over the note, and the two go back together.
	const turned = round(f - AT.sweep), done = turned === 360, turn = turned / 360;
	const home = ramp(f, AT.home, 60, ease.camera), hub = { x: lerp(HUB.x, FAR.x, home), y: lerp(HUB.y, FAR.y, home) };
	const leave = ramp(f, AT.leave, 24, ease.in), here = f >= AT.clock && leave < 1, come = pop(f, AT.clock, { damping: 20, stiffness: 150 });
	const long = ramp(f, AT.line, 14, ease.inOut) * (1 - ramp(f, AT.leave - 2, 18, ease.in));

	// The window comes up over the note, and drops away as soon as Restore is pressed.
	const rise = ramp(f, AT.list, 32, ease.camera), drop = ramp(f, AT.drop, 20, ease.in), shown = rise > 0 && drop < 1;
	const pane = { x: 960 - (LIST.w * LIST.zoom) / 2, y: 540 - (LIST.h * LIST.zoom) / 2, w: LIST.w * LIST.zoom, h: LIST.h * LIST.zoom };
	const away = 1040 * (1 - rise) + 1040 * drop + drift(f, 1.5, 5);

	// The entry of yesterday wakes up slowly: everything the app changes under the pointer, but softly.
	const awake = ramp(f, AT.list + 22, 30, ease.inOut), blend = (from: string, to: string) => `color-mix(in srgb, var(${to}) ${100 * awake}%, var(${from}))`;
	const list: Patch[] = [
		{ on: ".app-container, .modal-bg, .modal-header-button, .vertical-tab-header", style: { display: "none" } },
		{ on: ".modal", style: { width: "100%", height: "100%", maxWidth: "none", maxHeight: "none", border: 0, borderRadius: 0, boxShadow: "none" } },
		{ on: ".setting-page.vertical-tab-content", attrs: { "data-scroll-top": String(LIST.roll) }, run: (el) => { el.scrollTop = LIST.roll; } },
		// The first row is scrolled away; without this a hair of it shows above the title.
		{ on: ".cs-recovery-row", style: (i) => ({ opacity: i === ROW ? 1 : i ? 0.5 : 0 }) },
		{ on: ".cs-version-marker", nth: ROW, style: { background: blend("--background-modifier-border", "--text-muted") } },
		{ on: ".cs-recovery-row .clickable-icon", nth: [2 * ROW, 2 * ROW + 1], style: { color: blend("--icon-color", "--icon-color-hover"), "--icon-opacity": String(lerp(0.85, 1, awake)) } as CSSProperties },
	];

	const go = ramp(f, AT.restore - 36, 32, ease.camera), a = { x: pane.x + BUTTON.x * LIST.zoom, y: pane.y + BUTTON.y * LIST.zoom };
	const hand = { x: lerp(2040, a.x, go), y: lerp(1010, a.y, go) + 1040 * drop, press: tap(f, AT.restore) };

	return (
		<Stage>
			{!done && <Sheet look="now" home={home} />}
			{turned > 0 && <Sheet look="first" home={home} clip={done ? undefined : pie(hub.x, hub.y, turned)} shadow={done ? 1 : 0} patches={hopping(f)} />}
			{here && (
				<>
					{long > 0 && <Hand {...hub} turn={LONG - (done ? 0 : turned)} long={long} from={turned > 0 && !done} />}
					<div style={{ position: "absolute", inset: 0, transformOrigin: `${hub.x}px ${hub.y}px`, transform: `translate(${hub.x - HUB.x}px, ${hub.y - HUB.y}px) scale(${lerp(0.8, 1, come) * (1 - 0.85 * leave)})`, opacity: ramp(f, AT.clock, 8, ease.linear) * (1 - ramp(leave, 0.5, 0.5, ease.linear)) }}>
						<Time turn={turn} slide={ramp(turn, 0.45, 0.2, ease.inOut)} />
					</div>
				</>
			)}
			{shown && (
				<div style={{ position: "absolute", left: pane.x, top: pane.y, width: pane.w, height: pane.h, transform: `translateY(${away}px) rotate(0.01deg)`, overflow: "hidden", borderRadius: 28, background: "#fff", boxShadow: windowShadow(1.6) }}>
					<div style={{ transformOrigin: "0 0", transform: `scale(${LIST.zoom})` }}><Obsidian scene={VERSIONS} patches={list} /></div>
				</div>
			)}
			{go > 0 && drop < 1 && <Cursor {...hand} kind="hand" size={104} />}
		</Stage>
	);
};
export const S15: React.FC = () => <Ready><Shot /></Ready>;
