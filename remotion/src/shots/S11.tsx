import { useCurrentFrame } from "remotion";
import { Camera, Stage, type Shot as Pose } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Keycap } from "../film/Keycap";
import { Window } from "../film/Window";
import { Icon } from "../lib/Icon";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene, take } from "../obsidian/library";
import { morphing } from "../obsidian/morph";
import { Obsidian, type Patch, type Scene } from "../obsidian/Obsidian";
import { blink, stateAt, Typing, type TakeData } from "../obsidian/Take";
import { film, mix } from "../theme";
import { beat } from "../timing";
import { END, LINE, SENTENCE } from "./S10";

/**
 * S11. The camera goes back from the sentence of S10: it is a line in a note, and beside it is
 * the ribbon. Three ways to a callout, each one real: the button in the ribbon and a row, three
 * keys, and what a right-click offers on a callout that is there. The interface goes, and the
 * callout stays.
 */
const AT = { open: 56, pick: 104, select: 126, command: 145, shift: 154, c: 163, raw: 168, box: 200, right: 230, close: 312 };
export const stills = { quick: 98, keys: 162, raw: 190, menu: 290 };

/** The app's window for the dialog, and the narrow one with the note (its column is as wide as in S12). */
const WIDE: [number, number] = [664, 640], NOTE = { w: 473, h: 420, view: [473, 420] };
/** The row "Idea" of the list, and how far the list is rolled to it. Measured with SIZE=664x640. */
const ROW = { nth: 11, x: 87.4, y: 761.1, w: 425.2, h: 44.8 }, ROLL = 503;
/** The note: x of the column, its width, and the tops of the first block and of the line under it. */
const COL = { x: 32, w: 409, first: 152.3, line: 221.1 };

/** How close the camera is to the callout and its menu. S12 starts from the same callout at the same size. */
export const CLOSE = 3.7;

/** The take `wrap`: the Idea that was just inserted stands above the sentence. */
const makeNote = (): TakeData => {
	const t = take("wrap"), [plain, blank, selected, title, body, box, end] = t.lines;
	const row = new DOMParser().parseFromString(scene("quick").html, "text/html").querySelectorAll(".cs-qi-preview .callout")[ROW.nth].outerHTML;
	const idea = `<div class="cm-embed-block cm-callout" tabindex="-1"><div class="markdown-rendered show-indentation-guide">${row}</div></div>`;
	const own = (l: number[], k = ""): TakeData["states"][number] => ({ k, l: [0, 1, ...l], w: [] });
	return {
		...t, scene: { ...t.scene, ...NOTE }, lines: [idea, blank, plain, selected, title, body, box, end], watch: [],
		states: [own([2, 1, 1]), own([3, 1, 1], "<select>"), own([4, 5, 1, 1], "<run>"), own([6, 1, 7], "<run>")],
		marks: { line: 0, selected: 1, raw: 2, box: 3 },
	};
};
let made: TakeData | undefined;
const theNote = () => (made ??= makeNote());
/** The note stands on nothing, without the app around it. */
const BARE: Patch[] = [
	{ on: ".app-container", style: { "--background-primary": "transparent", "--background-secondary": "transparent", background: "transparent" } as React.CSSProperties },
	{ on: ".inline-title, .view-header, .workspace-tab-header-container, .status-bar", style: { opacity: 0 } },
];
/** Where the camera ends, and the callout as it is then: S12 takes over from here. */
export const STILL = { x: COL.x + COL.w / 2 + 0.27, y: COL.line + 50.4, zoom: CLOSE, rotate: 0.01 };
export const Made: React.FC<{ cam: Pose }> = ({ cam }) => (
	<Camera {...cam}>
		<Typing take={theNote()} state="box" background="none" caret={0} patches={[...BARE, { on: ".cm-callout .callout, .cm-callout .markdown-rendered", style: { width: COL.w } }, { on: ".cm-content > *", nth: 0, style: { opacity: 0 } }]} />
	</Camera>
);

/** What the plugin puts in the menu of a callout (contextmenu/items.ts), with its icons. */
const ITEMS = ["Copy callout Markdown", "Set callout closed (-)", "Make callout non-collapsible", "Edit callout settings", "Open Callout Studio settings"], ITEM_H = 24.4;
const theMenu = (() => {
	let menu: Scene | undefined;
	return () => {
		if (menu) return menu;
		const real = cut(scene("context"), ".menu", { w: 240, h: 150 }), page = new DOMParser().parseFromString(real.html, "text/html"), at = (on: string) => page.querySelector(on)!;
		at(".menu").classList.remove("mod-no-icon");
		const own = [...page.querySelectorAll('.menu-item[data-section="callout-studio"]')];
		own[2].querySelector("svg")!.innerHTML = '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>';
		own.forEach((item, i) => { item.querySelector(".menu-item-title")!.textContent = ITEMS[i]; });
		at(".menu-scroll").replaceChildren(own[0].parentElement!);
		return (menu = { ...real, html: page.body.innerHTML });
	};
})();

/** The line of the note "Launch plan" that makes way for the sentence. */
const PARAGRAPH = ".mod-root .cm-content > .cm-line.cm-active";
/** The dialog in the window (measured), and the button it grows out of. */
const MODAL = { x: 66.4, y: 48 }, BUTTON = { x: 21.5, y: 270 };
/** Where the line of the note begins that holds the sentence, and its middle: measured to a hundredth, so that the cut from S10 cannot be seen. */
const NOTE_LINE = { x: 276, y: 367.4 };

const Shot: React.FC = () => {
	const f = useCurrentFrame(), note = theNote(), end = note.states.length - 1;

	// ---- The window with the ribbon ------------------------------------------------
	// From the sentence, where S10 left it, back to the ribbon and its button; there it still drifts back a little.
	const place = { x: NOTE_LINE.x - LINE.from, y: NOTE_LINE.y - LINE.middle };
	const cameraA = (n: number) => {
		const go = ramp(n, 0, 52, ease.inOut);
		return { x: lerp(END.x + place.x, 288, go), y: lerp(END.y + place.y, 215.5, go), zoom: Math.exp(lerp(Math.log(END.zoom), Math.log(2.95), go)) * (1 - 0.012 * ramp(n, 24, 84, ease.inOut)), rotate: END.rotate };
	};
	const camA = cameraA(f), leave = ramp(f, AT.pick + 2, 13, ease.soft);
	const seeA = (x: number, y: number) => ({ x: 960 + (x - camA.x) * camA.zoom, y: 540 + (y - camA.y) * camA.zoom });
	const open = pop(f, AT.open + 2, { damping: 21, stiffness: 250 }), roll = ROLL * ramp(f, 69, 22, ease.camera);
	const over = f >= 89, around = ramp(f, 1, 30, ease.inOut);

	// ---- The note --------------------------------------------------------------------
	const keys = [-Infinity, AT.select, AT.raw, AT.box], state = stateAt(keys, f);
	const near = ramp(f, AT.pick + 9, beat(0.8), ease.camera), back = ramp(f, AT.box, 34, ease.camera), last = ramp(f, AT.close - 4, beat(8) - 1 - AT.close + 4, ease.camera);
	// It opens with the inserted bar exactly where the chosen row was.
	const picked = cameraA(AT.pick), from = { x: COL.x + picked.x - ROW.x, y: COL.first + picked.y - (ROW.y - ROLL), zoom: picked.zoom };
	const line = { x: COL.x + 144.5, y: COL.line + 59.8, zoom: 4.7 }, still = STILL, menu = { ...still, y: still.y + 72 };
	const through = (k: "x" | "y") => lerp(lerp(lerp(from[k], line[k], near), menu[k], back), still[k], last);
	const camB = { x: through("x"), y: through("y"), zoom: Math.exp(lerp(lerp(lerp(Math.log(from.zoom), Math.log(line.zoom), near), Math.log(menu.zoom), back), Math.log(still.zoom), last)), rotate: 0.01 };
	const sweep = ramp(f, AT.select, 15, ease.inOut), chosen = state === 1;
	/** The line that makes it a callout comes in from above and pushes the sentence down. */
	const push = ramp(f, AT.raw - 1, 18, ease.inOut), pushing = state === 2 && push < 1;
	// The loose sentence stands on the film's page; with the callout the page of a note is there.
	const page = ramp(f, AT.box, 20, ease.soft), calm = 1 - ramp(f, AT.pick + 20, 20, ease.soft);
	const barWide = lerp(ROW.w, COL.w, ramp(f, AT.pick, 14, ease.soft));
	const patches: Patch[] = [
		...BARE,
		// White under the chosen bar, so its cream stays clean on the film's page.
		{ on: ".cm-callout .callout, .cm-callout .markdown-rendered", nth: [0, 1], style: { width: barWide } },
		{ on: ".cm-callout .markdown-rendered", nth: 0, style: { background: "#ffffff", borderRadius: 4 } },
		{ on: ".cm-content > *", nth: [0], style: { opacity: calm } },
		{ on: ".cm-content", style: { "--blockquote-border-color": `rgba(136,105,241,${0.32 * push})` } as React.CSSProperties },
		...(pushing ? [
			{ on: ".cm-content > *", nth: 2, style: { transform: `translateY(${-24 * (1 - push)}px)`, clipPath: `inset(${24 * (1 - push)}px -20px -4px -20px)`, opacity: ramp(push, 0, 0.6, ease.linear) } },
			{ on: ".cm-content > *", nth: 3, style: { transform: `translate(${-14 * (1 - push)}px, ${-24 * (1 - push)}px)` } },
		] : []),
		...(state === 0 ? [{ on: ".cm-line", style: { opacity: ramp(f, AT.pick + 15, 10, ease.soft) } }] : []),
		...morphing(note, keys, f),
	];

	// ---- Three keys ------------------------------------------------------------------
	const caps = [{ at: AT.command, mark: <Icon name="command" size={112} stroke={1.9} />, note: "command" }, { at: AT.shift, mark: <Icon name="arrow-big-up" size={128} stroke={1.75} />, note: "shift" }, { at: AT.c, mark: "C", note: undefined }];
	const gone = ramp(f, AT.c + 5, 14, ease.in);

	// ---- The right-click ---------------------------------------------------------------
	const spot = { x: 812, y: 398 }, shown = ramp(f, AT.right + 1, 5, ease.out) * (1 - ramp(f, AT.close, 6, ease.linear));
	const rowAt = (i: number) => spot.y + (7 + (i + 0.5) * ITEM_H) * CLOSE;
	// The arrow only goes along the entries. Nothing is chosen.
	const arrow = (() => {
		const come = ramp(f, AT.right - 32, 27, ease.camera), down = ramp(f, AT.right + 14, 64, ease.inOut), off = ramp(f, AT.close, 22, ease.in);
		return { x: lerp(lerp(lerp(1500, spot.x, come), spot.x + 800, ramp(f, AT.right + 10, 40, ease.inOut)), 2080, off), y: lerp(lerp(lerp(1180, spot.y, come), rowAt(4) + 10, down), 1010, off), press: tap(f, AT.right) };
	})();
	const lit = f < AT.right + 14 ? -1 : clamp(Math.floor(((arrow.y - spot.y) / CLOSE - 7) / ITEM_H), 0, 4);
	const hand = (() => {
		const go = ramp(f, 18, AT.open - 24, ease.camera), into = ramp(f, AT.open + 9, 26, ease.camera), spotOn = seeA(ROW.x + 262, ROW.y - ROLL + 27), knob = seeA(BUTTON.x + 3, BUTTON.y + 4);
		return { x: lerp(lerp(1240, knob.x, go), spotOn.x, into), y: lerp(lerp(1220, knob.y, go), spotOn.y, into) , press: Math.max(tap(f, AT.open), tap(f, AT.pick)) };
	})();

	return (
		<Stage color={mix(film.bg, "#ffffff", page)} dots={1 - page}>
			{leave < 1 && (
				<div style={{ position: "absolute", inset: 0, opacity: 1 - leave, filter: leave > 0 ? `blur(${leave * 14}px)` : undefined, transform: `scale(${1 - leave * 0.05})` }}>
					<Camera {...camA}>
						<Window scene={scene(f < AT.open + 2 ? "ribbon" : "quick")} size={WIDE} patches={[
							{ on: ".tooltip", style: { display: "none" } },
							// Areas that scroll are drawn apart, and softer. Here nothing scrolls.
							{ on: ".cm-scroller, .nav-files-container", style: { overflow: "clip" } },
							// The sentence is a line of this note from the first frame on (a sixteenth of a pixel lower, to be rounded as in S10). What is around it comes up as the camera goes back.
							{ on: PARAGRAPH, html: SENTENCE, style: { position: "relative", top: 0.0625 } },
							...(around < 1 ? [{ on: `.workspace-ribbon, .mod-left-split, .workspace-tab-header-container, .view-header, .mod-root .inline-title, .mod-root .cm-content > *:not(${PARAGRAPH})`, style: { opacity: around } }] : []),
							{ on: ".side-dock-ribbon-action", nth: 7, ...(f > AT.open - 10 ? { add: "ob-hover" } : {}), style: { transform: `scale(${1 - 0.14 * tap(f, AT.open)})` } },
							// Behind the dialog there is only the empty window: no chopped words at its sides.
							...(f >= AT.open ? [{ on: ".workspace > .workspace-split, .workspace-tab-header-container", style: { opacity: 1 - ramp(f, AT.open, 12, ease.linear) } }] : []),
							// It grows out of the button, solid from the first moment: no text is ever seen through it.
							{ on: ".modal", style: { transformOrigin: `${BUTTON.x - MODAL.x}px ${BUTTON.y - MODAL.y}px`, transform: `scale(${lerp(0.02, 1, open)})` } },
							{ on: ".modal-bg", style: { opacity: 0.85 * Math.min(1, open) } },
							{ on: ".modal-content", run: (el) => { el.scrollTop = roll; } },
							...(over ? [{ on: ".cs-qi-row", nth: ROW.nth, add: "is-active" }] : []),
							...(f >= AT.pick ? [{ on: ".cs-qi-row", nth: ROW.nth, style: { opacity: 0 } }] : []),
						]} />
					</Camera>
				</div>
			)}
			{f >= AT.pick && (
				<Camera {...camB}>
					<Typing take={note} state={state} background="none" caret={state === 0 || (chosen && sweep < 1) ? 0 : blink(f, chosen ? Math.max(keys[1], ...[AT.command, AT.shift, AT.c].filter((k) => k <= f)) : keys[state]) * (state === end ? 0 : 1)} caretColor={film.accent} caretWidth={1.1} patches={patches}>
						{(chosen || pushing) && <div style={{ position: "absolute", left: COL.x + 14 * push, top: COL.line + 2 + 24 * push, opacity: 1 - push, width: 289 * sweep, height: 19.5, background: "rgba(120,82,238,.24)", mixBlendMode: "multiply" }} />}
					</Typing>
				</Camera>
			)}
			{f >= AT.command - 24 && gone < 1 && caps.map((c, i) => {
				const come = pop(f, AT.command - 22 + i * 3, { damping: 17, stiffness: 170 }), down = ramp(f, c.at - 4, 4, ease.soft) * (1 - ramp(f, AT.c + 6, 8, ease.soft));
				return <div key={i} style={{ position: "absolute", left: 960 + (i - 1) * 314 - 135, top: lerp(1180, 510, come) + gone * 640 }}><Keycap size={270} press={down} note={c.note} color={down > 0.5 ? film.accent : film.ink}>{c.mark}</Keycap></div>;
			})}
			{shown > 0 && <div style={{ position: "absolute", left: spot.x, top: spot.y + (menu.y - camB.y) * CLOSE, transformOrigin: "0 0", transform: `scale(${CLOSE * lerp(0.96, 1, shown)})`, opacity: shown }}><Obsidian scene={theMenu()} background="none" patches={[{ on: ".menu", style: { left: 0, top: 0 } }, ...(lit >= 0 ? [{ on: ".menu-item", nth: lit, add: "selected" }] : [])]} /></div>}
			{f < AT.pick + 16 && <Cursor {...hand} kind="hand" size={104} opacity={1 - ramp(f, AT.pick + 6, 9, ease.soft)} />}
			{f >= AT.right - 32 && <Cursor {...arrow} kind="arrow" size={92} />}
		</Stage>
	);
};
/** A click: the cursor goes down for a moment and comes up again. */
const tap = (f: number, at: number) => ramp(f, at - 5, 5) * (1 - ramp(f, at + 3, 11));
export const S11: React.FC = () => <Ready><Shot /></Ready>;
