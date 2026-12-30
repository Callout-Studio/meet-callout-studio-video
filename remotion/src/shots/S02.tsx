import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { BEFORE, Desk, DESK, SIZES } from "../film/Desk";
import { Window } from "../film/Window";
import { clamp, ease, lerp, ramp, seeded } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut, textOf } from "../obsidian/cut";
import { scene } from "../obsidian/library";
import { Obsidian, type Patch } from "../obsidian/Obsidian";
import { film, mix } from "../theme";
import { OPENING, SHOTS } from "../timing";
import { FLAT, HAIR, Handheld, writing } from "./S01";
import { AROUND, LINE, LineCaret, Note, widthOf } from "./S03";

/**
 * S02. "Somewhere in there, the important stuff gets buried." The camera falls out of
 * the desk of S01 onto one line, and from then on the line stands still, to the pixel. While the
 * camera still brakes, rows and short paragraphs of all the other notes begin to rain down on it,
 * faster and faster, until only its last words and the caret look out of the heap. Then the whole
 * heap loses its hold and slides off, and S03 goes on with the line, which never moved.
 */
/** The rain: when its first slip lands, the last but three, and the very last. Then the heap stands, and at `GO` it slides off. */
const FIRST = 53, FULL = 164, HEAPED = 182, GO = 216, FALL = 18;
export const stills = { heap: HEAPED + 16 };

/** The middle of "Send the deck by Friday" in the Weekly window. */
const NOTE = DESK.weekly, WEEKLY = { x: 149.35, y: 218.15 };
/** The same point on the desk, and how much closer the camera goes to it. */
const ON_DESK = { x: NOTE.x + WEEKLY.x * NOTE.k, y: NOTE.y + WEEKLY.y * NOTE.k }, CLOSE = LINE.k / NOTE.k;
/** In the fastest part of the dive, while the caret is dark, the line changes over from the desk's drawing to the one S03 goes on with. */
const OVER = 22;

/** Longer thoughts of the other notes, as they wrap on paper. */
const THOUGHTS = [
	["He writes that small steps feel like nothing", "while you take them, and like everything", "when you look back."],
	["The first morning has no plan on purpose:", "walk down to the river, find coffee,", "and only then open the map."],
	["We talked about the sign-up page for an hour", "and still have two versions. Maya will try", "both with five people before Thursday."],
	["The dough was too wet this time. Less water,", "and let it rest longer before shaping."],
	["If it rains on Saturday we move the picnic", "to the studio and borrow chairs from Noam."],
	["Dana knows a printer near the station", "who can do the posters in two days."],
];
/** The heap, in the order it falls: note and row (or "thought" and its number), middle of the slip and size of its text in the frame, turn. It lies evenly around the middle; only "by Friday" keeps its gap. */
type Slip = [note: string, row: number, x: number, y: number, size: number, turn: number];
const HEAP: Slip[] = [
	["thought", 0, 470, 985, 50, -2.5], ["thought", 1, 1450, 960, 50, 2], ["book", 1, 960, 1050, 50, 1], ["monday", 2, 1640, 1062, 50, -2],
	["thought", 4, 250, 250, 46, 3], ["lisbon", 2, 1000, 940, 50, -2], ["bread", 2, 160, 830, 46, 3.5], ["todo", 11, 1780, 850, 58, -3.5],
	["thought", 2, 1010, 800, 46, 2], ["todo", 4, 420, 840, 60, -3], ["thought", 3, 1620, 215, 46, -3], ["todo", 8, 1450, 805, 50, -2.5],
	["thought", 5, 160, 560, 44, -3], ["todo", 3, 330, 735, 58, 2], ["weekly", 1, 1700, 740, 48, 3], ["lisbon", 5, 860, 895, 46, -1.5],
	["monday", 4, 740, 715, 50, -3], ["todo", 5, 1240, 745, 60, 1.5], ["lisbon", 6, 1560, 672, 46, -2], ["ideas", 2, 480, 655, 48, 2.5],
	["bread", 4, 1090, 662, 48, -1], ["todo", 2, 705, 548, 66, -3], ["todo", 6, 1850, 650, 60, -4], ["todo", 14, 160, 660, 58, 3],
	["todo", 10, 1882, 470, 54, 3], ["todo", 9, 1893, 566, 62, 4], ["ideas", 0, 320, 440, 54, 2.5], ["weekly", 3, 1330, 392, 56, -2],
	["ideas", 4, 790, 398, 48, -2], ["todo", 7, 1720, 372, 56, -3.5], ["lisbon", 4, 260, 340, 50, -3], ["book", 3, 1000, 300, 50, 2],
	["todo", 13, 1420, 285, 58, 3], ["lisbon", 0, 640, 290, 48, -2.5], ["bread", 0, 1010, 205, 46, -2], ["todo", 15, 420, 190, 60, -4],
	["todo", 0, 1500, 170, 58, 4], ["book", 0, 950, 130, 62, -2],
];

const LAST = HEAP.length - 3;
/** When a slip lands, in frames: faster and faster, and then three stragglers. */
const lands = (i: number) => (i < LAST ? lerp(FIRST, FULL, (Math.sqrt(i + 1) - 1) / (Math.sqrt(LAST) - 1)) : [FULL + 3, FULL + 8, HEAPED][i - LAST]);
/** Height of a strip, in the app's pixels. */
const H = 34;

/** The editor's own scroll area keeps its margins when a row is cut out of it; here it must not. In S01 nothing is ticked off yet. */
const BARE: Patch[] = [
	{ on: ".cm-scroller", style: { display: "contents" } },
	{ on: ".cm-line[data-task='x']", attrs: { "data-task": " " } },
	{ on: "input[checked]", attrs: { "data-task": " " }, run: (el) => { el.removeAttribute("checked"); return () => el.setAttribute("checked", ""); } },
];

/** A row of a note, or a longer thought, on a piece of paper torn off at both ends, in the app's pixels. */
const Paper: React.FC<{ note: string; row: number; shade: number; lift: number }> = ({ note, row, shade, lift }) => {
	const { part, wide, high, edge } = useMemo(() => {
		const thought = note === "thought" ? THOUGHTS[row] : undefined, from = thought ? undefined : scene(`desk-${note}-plain`);
		const words = from ? textOf(from, ".cm-line", row) : "", rand = seeded(row * 7 + note.length), mark = note === "todo" ? 35 : words.startsWith("- ") ? 27 : 0;
		const w = (thought ? Math.max(...thought.map(widthOf)) : mark + widthOf(words.replace(/^- /, "").trim())) + 26, h = H + 24 * ((thought?.length ?? 1) - 1), teeth = Math.round((h / H) * 8);
		const torn = (x: number, down: boolean) => Array.from({ length: teeth }, (_, n) => `L${(x + (rand() - 0.5) * 1.5).toFixed(2)} ${(((down ? n + 1 : teeth - n) * h) / (teeth + 1)).toFixed(2)}`).join("");
		return { part: from && cut(from, ".cm-line", { nth: row, w: 460, h: 25 }), wide: w, high: h, edge: `M0 0H${w}${torn(w, true)}L${w} ${h}H0${torn(0, false)}Z` };
	}, [note, row]);
	return (
		<div style={{ position: "relative", width: wide, height: high }}>
			<svg width={wide} height={high} style={{ position: "absolute", overflow: "visible", filter: `drop-shadow(0 ${lerp(0.5, 5, lift)}px ${lerp(0.9, 5, lift)}px rgba(45,36,82,.2)) drop-shadow(0 ${lerp(2.4, 13, lift)}px ${lerp(4, 13, lift)}px rgba(45,36,82,.2))` }}>
				<path d={edge} fill={mix("#ffffff", "#e4e1ec", shade)} stroke="rgba(31,27,46,.3)" strokeWidth={0.3} strokeLinejoin="round" />
			</svg>
			<div style={{ position: "absolute", left: 13, top: (H - 25) / 2, opacity: 0.72 }}>
				{part ? <Obsidian scene={part} background="none" patches={BARE} /> : THOUGHTS[row].map((text) => <div key={text} style={{ fontFamily: "Inter", fontSize: 16, lineHeight: "24px", whiteSpace: "nowrap", color: "#222222" }}>{text}</div>)}
			</div>
		</div>
	);
};
const Shot: React.FC = () => {
	const f = useCurrentFrame(), before = SHOTS.S01.durationInFrames - OPENING;
	const line = writing("weekly", before + f), lit = f > HEAPED ? 1 : line.caret;

	// The dive: fast, and then the brakes. `seen` is where the middle of the line is in the frame, and how large; after the dive nothing moves it any more.
	const zoom = CLOSE ** ramp(f, 2, 46, ease.camera), far = (CLOSE - zoom) / (CLOSE - 1);
	const seen = { x: lerp(960, ON_DESK.x, far), y: lerp(540, ON_DESK.y, far), zoom: NOTE.k * zoom };

	const alone = ramp(f, 12, 30, ease.soft), calm = { opacity: 1 - alone }, pen = { caretColor: film.accent, caretWidth: 1.6 };
	const quiet: Patch[] = [
		...FLAT, ...BEFORE,
		{ on: ".cm-line", nth: [0, 1], style: calm },
		{ on: ".list-bullet, .inline-title, .view-header, .workspace-tab-header-container, .status-bar", style: calm },
		...(f < OVER ? [] : [{ on: ".cm-line", nth: 2, style: { color: "transparent" } }]),
	];
	return (
		<Stage>
			<Camera x={ON_DESK.x + (960 - seen.x) / zoom} y={ON_DESK.y + (540 - seen.y) / zoom} zoom={zoom} rotate={HAIR}>
				<Desk move={(k) => ({ opacity: k === "weekly" || f < 50 ? 1 : 0 })} note={(k) => {
					if (k === "weekly") return <Window {...line} caret={f < OVER ? line.caret : 0} {...pen} size={SIZES.weekly} patches={quiet} />;
					if (f >= 50) return null;
					// Everybody else goes on typing until they are out of the picture.
					const own = writing(k, before + f);
					return k === "ideas" ? <Handheld {...own} /> : <Window {...own} {...pen} size={SIZES[k]} patches={[...FLAT, ...BEFORE]} />;
				}} />
			</Camera>
			{f >= OVER && (
				<>
					{/* Of S03's note only the one row is there, as long as the desk still shows the others. */}
					<div style={{ position: "absolute", inset: 0, clipPath: alone < 1 ? `inset(${seen.y - 12 * seen.zoom}px 0 ${1080 - seen.y - 12 * seen.zoom}px ${seen.x - 91 * seen.zoom}px)` : undefined }}>
						<Note view={{ x: LINE.x + (960 - seen.x) / seen.zoom, y: LINE.y + (540 - seen.y) / seen.zoom, zoom: seen.zoom }} patches={[{ on: AROUND, style: { opacity: 0 } }]} />
					</div>
					<LineCaret {...seen} lit={lit} />
				</>
			)}
			<div style={{ position: "absolute", inset: 0 }}>
				{HEAP.map(([note, row, x, y, size, turn], i) => {
					const t = clamp((f - lands(i) + FALL) / FALL);
					if (t === 0) return null;
					// It falls like a thing with weight, gives a little where it lands, and lies.
					const rand = seeded(i + 40), fall = 1 - t * t, tilt = rand() - 0.5, down = Math.max(0, f - lands(i)), give = Math.sin(down / 2.4) * Math.exp(-down / 3.2);
					// All let go at once, the lowest a hair sooner, and only get faster from there.
					const dx = (x - 960) / 1000, away = clamp((f - GO - 2 * (1 - y / 1080) - rand()) / 32) ** 1.7;
					const spot = { x: x + away * dx * 260, y: y + 12 * give + away * 1350 };
					return (
						<At key={`${note}${row}`} x={spot.x} y={spot.y - fall * (spot.y + 260)} scale={(size / 16) * (1 + 0.1 * fall)} rotate={turn + (fall * 34 - give * 7) * tilt + away * tilt * 64} anchor={[0.5, 0.5]}>
							<Paper note={note} row={row} lift={fall} shade={clamp(1 - i / LAST, 0, 1)} />
						</At>
					);
				})}
			</div>
			<div style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", opacity: ramp(f, FIRST, HEAPED - FIRST, ease.inOut) * (1 - ramp(f, GO, 36, ease.linear)), background: "radial-gradient(1250px 800px at 1100px 545px, rgba(66,58,104,0) 30%, rgba(66,58,104,.1) 62%, rgba(66,58,104,.23) 100%)" }} />
		</Stage>
	);
};
export const S02: React.FC = () => <Ready><Shot /></Ready>;
