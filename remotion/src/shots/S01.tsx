import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { BEFORE, counted, DESK, Desk, onPhone, SIZES, type NoteKey } from "../film/Desk";
import { KEYBOARD, Keyboard, Phone } from "../film/Phone";
import { Window } from "../film/Window";
import { ease, lerp, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { take } from "../obsidian/library";
import type { Patch } from "../obsidian/Obsidian";
import { blink, rhythm, stateAt, Typing, type TakeData } from "../obsidian/Take";
import { film } from "../theme";
import { OPENING } from "../timing";

/**
 * S01. "So you use Obsidian. It starts with one empty note. Soon there are meeting notes, ideas at two a.m., and a to-do list that just keeps growing."
 * A new note is called Untitled. The mouse picks the word with a double click, and its name is typed over it, huge.
 * Until then the camera stands still. It pulls back and it is a real Obsidian window. One after the other the meeting, the phone and the to-do list
 * come in. Nobody hurries, and nobody ever stops: every note is being typed until the cut, and after it.
 */
/** All moments below are counted from the end of the opening, in which Untitled is picked; there they are less than 0. */
export const stills = { untitled: OPENING - 8, title: OPENING + 86, window: OPENING + 268, phone: OPENING + 470, desk: OPENING + 612 };
/** The two clicks. The first one only puts the caret into the word, the second one selects it. */
const CLICKS = [-21, -11];

/** Monday's window is a little narrower than the one it was typed in: its text stands in the middle, so the selected title moves along. */
const narrower = (typed: TakeData): TakeData => {
	const aside = (SIZES.monday![0] - typed.scene.w) / 2;
	return { ...typed, states: typed.states.map((s) => (s.m ? { ...s, m: s.m.map(([x, ...rest]) => [x + aside, ...rest] as typeof s.m[number]) } : s)) };
};

/** What comes before the recording: the word as it is, and then with the caret where the first click fell, between its i and its t. That caret lies over the word: between the letters it would push them. */
const HIT = [369.85, 109, 0, 31];
const untouched = (typed: TakeData): TakeData => {
	const [picked] = typed.states, plain = { ...picked, m: undefined, w: [typed.bits.length, ...picked.w!.slice(1)] };
	return { ...typed, bits: [...typed.bits, "Untitled"], states: [plain, { ...plain, c: HIT }, ...typed.states] };
};
/** One note being written: `keys` says when each letter falls, `from` when its window comes in. */
interface Written { take: TakeData; keys: number[]; from: number }
/** Somebody has typed up to letter `first` before we look; from frame `at` on the rest follows. Nothing is typed after the moment `last`. */
const goingOn = (t: TakeData, first: number, options: Parameters<typeof rhythm>[1], last?: string): number[] => {
	const rest = { ...t, states: t.states.slice(first), marks: Object.fromEntries(Object.entries(t.marks).filter(([, i]) => i > first).map(([name, i]) => [name, i - first])) };
	const end = last ? t.marks[last] : Infinity;
	return [...Array<number>(first).fill(-Infinity), ...rhythm(rest, options)].map((key, i) => (i > end ? Infinity : key));
};
/** The meeting has got to "Send the deck by Friday" shortly before the cut, and rests there: S02 needs the caret behind that line. */
const DECK = 606;
let notes: Record<NoteKey, Written> | undefined;
const written = () => (notes ??= (() => {
	const monday = narrower(counted(take("monday"))), weekly = counted(take("weekly")), ideas = take("ideas"), todo = counted(take("todo"));
	return {
		monday: { take: untouched(monday), from: -OPENING, keys: [-Infinity, ...CLICKS, ...rhythm(monday, { at: 34, cps: 7, seed: 5, hit: { name: 90, body: 110 } }).slice(1)] },
		weekly: { take: weekly, from: 330, keys: goingOn(weekly, 41, { at: 326, seed: 3, hit: { deck: DECK } }, "deck") },
		ideas: { take: ideas, from: 397, keys: goingOn(ideas, 12, { at: 402, cps: 7, seed: 8 }) },
		todo: { take: todo, from: 497, keys: goingOn(todo, 183, { at: 494, cps: 8, seed: 11 }) },
	};
})());
/** What a note shows at frame `f` of this shot; S02 asks for the frames after the cut. */
export const writing = (key: NoteKey, f: number) => {
	const { take, keys } = written()[key], state = stateAt(keys, f);
	return { take, state, caret: blink(f, Math.max(0, keys[state])), since: f - keys[state] };
};

/**
 * An area that can scroll, or a glass button, is a layer of its own for the browser, and the words in and above it
 * are set on whole pixels before the camera moves them: they tremble. Here nothing scrolls, and the glass is over black.
 */
export const FLAT: Patch[] = [
	{ on: ".cm-scroller, .nav-files-container, .workspace-tab-header-container-inner, .mobile-toolbar-options-list", style: { overflow: "hidden" } },
	{ on: ".mod-raised", style: { backdropFilter: "none" } },
];
/** The same for a dialog: whatever can scroll in it. */
export const HELD: Patch = { on: ".modal, .modal *", run: (el) => { if (/auto|scroll/.test(getComputedStyle(el).overflow)) el.style.setProperty("overflow", "hidden", "important"); return () => el.style.removeProperty("overflow"); } };
/** A hair of rotation, from the first frame to the last and on into S02: only turned letters may stand between two pixels, at rest as well as in a movement. */
export const HAIR = 0.025;

/** What the camera looks at: a point of the desk and how close it is. The first two are Monday's window: its title, and the note. */
const { x: X, y: Y, k: K } = DESK.monday, onMonday = (x: number, y: number, zoom: number) => ({ x: X + x * K, y: Y + y * K, zoom: zoom / K });
const TITLE = onMonday(374, 126, 10.4), NOTE = onMonday(330, 180, 2.8);
const MEETING = { x: 632, y: 640, zoom: 1.24 };
/** The whole upper half of the phone; its keyboard stays where it is, below the frame. */
const PHONE = { x: 1246, y: 392, zoom: 1.5 };
const ALL = { x: 960, y: 540, zoom: 1 };

/** The mouse, in the frame's pixels: it comes to the middle of the word, clicks twice, and is out of the picture before the first key falls. */
const GONE = 30;
const mouse = (f: number) => {
	const come = ramp(f, -66, 38, ease.camera), go = ramp(f, 0, GONE, ease.in);
	const press = Math.max(...CLICKS.map((at) => ramp(f, at - 4, 4, ease.soft) * (1 - ramp(f, at + 1, 6, ease.soft))));
	return { x: lerp(lerp(1700, 944, come), 1330, go), y: lerp(lerp(1130, 598, come), 1130, go), press };
};

const Shot: React.FC = () => {
	const f = useCurrentFrame() - OPENING;
	const back = ramp(f, 100, 180, ease.camera), meet = ramp(f, 296, 117, ease.camera), phone = ramp(f, 405, 80, ease.camera), all = ramp(f, 505, 84, ease.camera);
	const stops: [typeof NOTE, number][] = [[NOTE, back], [MEETING, meet], [PHONE, phone], [ALL, all]];
	const via = (k: "x" | "y") => stops.reduce((v, [to, t]) => lerp(v, to[k], t), TITLE[k]);
	const first = Math.exp(lerp(Math.log(TITLE.zoom), Math.log(NOTE.zoom), back)), zoom = lerp(lerp(lerp(first, MEETING.zoom, meet), PHONE.zoom, phone), ALL.zoom, all);
	return (
		<Stage>
			<Camera x={via("x")} y={via("y")} zoom={zoom} rotate={HAIR}>
				<Desk
					// While the camera is at the phone, the window of the meeting stands a little aside.
					move={(k, p) => (k === "monday" ? {} : { x: p.x + (1 - ramp(f, written()[k].from, 46)) * 1700 - (k === "weekly" ? 64 * phone * (1 - all) : 0) })}
					note={(k) => {
						if (f < written()[k].from) return null;
						const { since, ...own } = writing(k, f), pen = { caretColor: film.accent, caretWidth: k === "monday" ? lerp(0.75, 1.6, back) : 1.6 };
						return k === "ideas" ? <Handheld {...own} since={since} />
							: <Window {...own} {...pen} size={SIZES[k]} patches={[...FLAT, ...BEFORE, ...(k === "monday" ? [{ on: ".view-header, .workspace-tab-header-container, .mod-left-split, .workspace-ribbon, .status-bar", style: { opacity: ramp(f, 110, 30, ease.soft) } }] : [])]} />;
					}}
				/>
			</Camera>
			{f < GONE && <Cursor {...mouse(f)} kind="hand" size={128} />}
		</Stage>
	);
};

/** Obsidian on the phone, with the key that was just pressed. */
export const Handheld: React.FC<{ take: TakeData; state: number; caret: number; since: number }> = ({ take, state, caret, since }) => {
	const pressed = { ch: take.states[state].k, t: Number.isFinite(since) ? 1 - ramp(since, 3, 8, ease.linear) : 0 };
	return (
		<Phone h={900}>
			<Typing take={{ ...take, scene: onPhone(take.scene) }} state={state} caret={caret} caretColor="#a882ff" caretWidth={1.6} theme="dark" patches={[...FLAT, { on: ".mobile-toolbar", style: { transform: `translateY(${-KEYBOARD}px)` } }]} />
			<div style={{ position: "absolute", left: 0, bottom: 0 }}><Keyboard press={pressed} /></div>
		</Phone>
	);
};
export const S01: React.FC = () => <Ready><Shot /></Ready>;
