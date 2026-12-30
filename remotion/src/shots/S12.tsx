import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { ease, lerp, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { scene } from "../obsidian/library";
import { Obsidian, type Patch, type Scene } from "../obsidian/Obsidian";
import { film } from "../theme";
import { beat } from "../timing";
import { CLOSE, Made, STILL } from "./S11";

/**
 * S12. The callout of S11 stands in its note, and is gone: note after note flicks by. The row of
 * tabs and the sidebar come in together, one from above and one from the side. The hand presses
 * the plugin's tab, which lists every project callout, and each click brings one back, always to
 * the same place of the frame. The picture is all app, from edge to edge.
 */
const AT = { drawer: beat(2.1), tab: 136, click: [190, 243, 298] };
export const stills = { list: 160, found: 212 };

/** The frame shows the app from the edge of the ribbon to its right border, and from under the tabs. With the sidebar it goes up by `UP`, to the row of tabs. */
const UP = 40;
export const Z = 2.42, SIZE = { w: 840, h: 640 }, SIDE = 296, LINE = 409;
export const CAM = { x: 45 + 960 / Z, y: 40 + 540 / Z, zoom: Z };
export const seen = (x: number, y: number) => ({ x: 960 + (x - CAM.x) * Z, y: 540 + (y - CAM.y) * Z });
/** The tabs of the plugin's list and of the Outline, in the row at the top. */
const finder = { x: seen(SIZE.w - SIDE + 146, 0).x, y: 19.5 * Z }, tab = { x: seen(SIZE.w - SIDE + 115, 0).x, y: 19.5 * Z };
/** Where every found callout stops: its top in the app's pixels, which brings its middle to the middle of the frame. */
const SPOT = 161.8;
/** The top of "Project note" in its note, before that is scrolled. */
const PROJECT = 270.6;
/** Where the camera of S11 leaves that callout. Until the camera is under way, at `SWAP`, it is S11's own. */
const START = { x: 442.69, y: PROJECT + 51.2 }, SWAP = 15;

const pageOf = (name: string) => new DOMParser().parseFromString(`<body>${scene(name).html}</body>`, "text/html");
/**
 * The note Ideas holds the same everywhere in the film: the map is an idea, the balcony a garden, the podcast
 * a playlist (their lines come from the phone of S18). So the list of callouts has them too, at their true lines.
 */
const ideas = (doc: Document) => {
	const note = doc.querySelector(".mod-root .cm-content"), rows = doc.querySelector('.cs-occurrences-file[data-path="Inbox/Ideas.md"]');
	if (note?.textContent!.includes("Pilot checklist")) {
		const [map, gap, balcony, , podcast] = [...pageOf("phone-ideas-special").querySelector(".cm-content")!.children].map((el) => el.cloneNode(true)), old = [...note.children];
		old[0].replaceWith(map, gap); old[1].replaceWith(balcony); old[5].replaceWith(podcast);
	}
	if (!rows) return;
	const place = (row: Element, at: string, lines: string[]) => {
		row.querySelector(".cs-occurrences-location")!.textContent = at;
		row.querySelectorAll(".cs-occurrences-excerpt-line").forEach((el, i) => { if (lines[i]) el.textContent = lines[i]; else el.remove(); });
	};
	const [pilot, podcast] = rows.querySelectorAll(".cs-occurrences-result");
	if (podcast) {
		const map = podcast.cloneNode(true) as Element, balcony = podcast.cloneNode(true) as Element;
		place(map, "Line 1 · Block", ["> [!idea] What if the map was the menu?"]); place(balcony, "Line 3 · Inline", ["Paint [!garden]{the balcony} blue."]); place(podcast, "Line 8 · Block", ["> [!music] A podcast of first sentences"]);
		pilot.before(map, balcony);
		rows.querySelector(".tree-item-flair")!.textContent = "4";
		// And Sunday is the note of S07 and S18: a walk, a bench and ice cream.
		const day = doc.querySelector('.cs-occurrences-file[data-path="Daily/Sunday.md"]'), one = day?.querySelector(".cs-occurrences-result");
		if (day && one) {
			const walk = podcast.cloneNode(true) as Element, bench = pilot.cloneNode(true) as Element, ice = podcast.cloneNode(true) as Element;
			place(walk, "Line 1 · Heading", ["## [!evening] A walk at seven"]); place(bench, "Line 3 · Block", ["> [!evening] The bench by the lake", "> Bring a jacket, and the good camera."]); place(ice, "Line 6 · Inline", ["Then [!evening]{ice cream} on the way home."]);
			one.replaceWith(walk, bench, ice);
			day.querySelector(".tree-item-flair")!.textContent = "3";
		}
		doc.querySelector(".cs-occurrences-summary")!.textContent = "24 occurrences in 9 files";
	}
	pilot.querySelector(".cs-occurrences-location")!.textContent = "Line 5 · Block";
};

const cache = new Map<string, Scene>();
/**
 * A scene with its file list closed, the way the app closes it, and if wanted with the note of
 * another scene in it. The callout that S11 made has the title it got there.
 */
export const view = (name: string, note?: string): Scene => {
	const id = `${name}+${note}`, ready = cache.get(id);
	if (ready) return ready;
	const doc = pageOf(name), q = (on: string) => doc.querySelector(on)!, left = q(".mod-left-split"), tabs = q(".mod-root .workspace-tabs");
	if (!left.classList.contains("is-sidedock-collapsed")) {
		q(".workspace").classList.remove("is-primary-sidedock-open", "is-left-sidedock-open");
		q(".workspace-ribbon").classList.add("is-collapsed");
		tabs.classList.add("mod-top-left-space");
		tabs.querySelector(".workspace-tab-header-container")!.prepend(left.querySelector(".sidebar-toggle-button")!);
		left.classList.add("is-sidedock-collapsed"); left.setAttribute("style", "width:0;display:none");
	}
	if (note) {
		const from = pageOf(note), leaf = (d: Document) => d.querySelector(".mod-root .cm-content")!.closest(".workspace-leaf")!, on = ".mod-root .workspace-tab-header-inner-title";
		leaf(doc).replaceWith(leaf(from));
		q(on).textContent = from.querySelector(on)?.textContent ?? "";
	}
	ideas(doc);
	const s = { ...scene(name), ...SIZE, view: [SIZE.w, SIZE.h], html: doc.body.innerHTML.replaceAll("Pilot checklist", "Project note") };
	cache.set(id, s);
	return s;
};

/** The notes that flick by after "Ideas", with the beats they appear at. The list has all of them. */
const NOTES = [["desk-lisbon-special", 1.05], ["find-2", 1.34], ["desk-bread-special", 1.6], ["desk-book-special", 1.84], ["launch", 2.08]] as const;
/** The three results: their scene, where the hand presses their row (x from the right), and how far their note is scrolled. The third one is a heading at the top: it stands there already. */
const FOUND = [{ name: "find-1", x: 72, y: 159, roll: PROJECT - SPOT }, { name: "find-2", x: 72, y: 263, roll: 331.3 - SPOT }, { name: "find-3", x: 60, y: 391, roll: 0 }];

/** The app's own flash of a found callout: 1.4 seconds, a ring and a tint. */
const flash = (f: number, at: number) => ramp(f, at + 3, 9, ease.soft) * (1 - ramp(f, at + 36, 50, ease.soft));
const tap = (f: number, at: number) => ramp(f, at - 5, 5) * (1 - ramp(f, at + 3, 11));

const Shot: React.FC = () => {
	const f = useCurrentFrame(), hit = AT.click.findLastIndex((at) => f >= at + 2), flick = NOTES.findLastIndex(([, at]) => f >= beat(at));
	const drawer = ramp(f, AT.drawer, 44, ease.camera), listed = ramp(f, AT.tab + 1, 16, ease.out);

	// ---- What the window shows -------------------------------------------------------
	const note = hit >= 0 ? FOUND[hit].name : flick >= 0 ? NOTES[flick][0] : "find-1";
	const app = hit >= 0 ? view(note) : view("find-project", note);
	const since = hit >= 0 ? AT.click[hit] + 2 : flick >= 0 ? beat(NOTES[flick][1]) : -99, slide = 1 - ramp(f, since, hit >= 0 ? 12 : 7, ease.out);
	const lit = hit >= 0 ? flash(f, AT.click[hit]) : 0, calm = hit >= 0 ? ramp(f, since, 12, ease.soft) * (1 - ramp(f, AT.click[2] + 30, 32, ease.soft)) : 0;
	const back = ramp(f, beat(0.1), beat(1.15), ease.camera), around = ramp(f, beat(0.25), 26, ease.soft);

	const patches: Patch[] = [
		{ on: ".app-container", style: { "--file-line-width": `${LINE}px` } as React.CSSProperties },
		{ on: ".mod-right-split", style: { width: SIDE * drawer } },
		{ on: ".mod-right-split > .workspace-tabs", style: { minWidth: SIDE } },
		{ on: ".status-bar", style: { display: "none" } },
		{ on: ".mod-root .cm-sizer", style: { marginTop: hit >= 0 ? -FOUND[hit].roll : 0, transform: slide ? `translateY(${slide * (hit >= 0 ? 40 : 26)}px)` : "none" } },
		{ on: ".mod-root .cm-callout > *", style: { boxShadow: "none" } },
		...(f < SWAP ? [{ on: ".mod-root .cm-callout", style: (_: number, el: HTMLElement) => (el.textContent!.includes("Project note") ? { visibility: "hidden" } : null) } as Patch] : []),
		...(around < 1 ? [{ on: ".view-header, .mod-root .inline-title, .mod-root .cm-content > *", style: (_: number, el: HTMLElement) => (el.querySelector(".callout")?.textContent?.includes("Project note") ? null : { opacity: around }) }] : []),
		// The found one comes forward and glows; the rest of the note, and every other row of the list, step back.
		...(hit >= 0 ? [
			{ on: ".mod-root .cm-content > *", style: (_: number, el: HTMLElement) => (el.matches(".cs-callout-flash-line") || el.querySelector(".cs-callout-flash") ? null : { opacity: 1 - 0.6 * calm }) },
			{ on: ".cs-occurrences-result:not([aria-current=true]), .cs-sidebar-file-head:not(.is-active), .cs-occurrences-summary", style: { opacity: 1 - 0.5 * calm } },
			{ on: ".cs-callout-flash, .cs-callout-flash-line", style: { transform: `scale(${1 + 0.1 * calm})`, outline: `2px solid color-mix(in oklch, ${film.accent} ${85 * lit}%, transparent)`, outlineOffset: -2, boxShadow: `inset 0 0 0 100vmax color-mix(in oklch, ${film.accent} ${14 * lit}%, transparent)` } },
		] : []),
		// Until the hand presses its tab, the sidebar is still empty.
		...(listed < 1 ? [
			{ on: ".mod-right-split .workspace-tab-container", style: { opacity: Math.min(1, listed * 1.6), transform: `translateY(${34 * (1 - listed)}px)` } },
			...(f <= AT.tab ? [{ on: ".mod-right-split .workspace-tab-header.is-active", remove: "is-active mod-active", ...(f > AT.tab - 10 ? { add: "ob-hover" } : {}) }] : []),
		] : []),
	];

	// ---- Camera and hand --------------------------------------------------------------
	// (Turned by a hair, text is not rounded to whole pixels.)
	const cam = { rotate: 0.01, x: lerp(START.x, CAM.x, back), y: lerp(START.y, CAM.y, back) - UP * drawer, zoom: Math.exp(lerp(Math.log(CLOSE), Math.log(Z), back)) };
	const stops = [
		{ at: AT.drawer + 6, x: 1990, y: 760 }, { at: AT.tab - 5, x: finder.x, y: finder.y },
		...FOUND.map((r, i) => ({ at: AT.click[i] - 5, ...seen(SIZE.w - r.x, r.y + UP) })),
		{ at: 352, ...tab },
	];
	const next = stops.findIndex((s) => f < s.at), to = next < 0 ? stops.length - 1 : next, from = Math.max(0, to - 1);
	const go = next < 0 ? 1 : next === 0 ? 0 : ramp(f, Math.max(stops[from].at + 14, stops[to].at - 34), Math.min(34, stops[to].at - stops[from].at - 14), ease.camera);
	const hand = { x: lerp(stops[from].x, stops[to].x, go), y: lerp(stops[from].y, stops[to].y, go), press: Math.max(tap(f, AT.tab), ...AT.click.map((at) => tap(f, at))) };

	return (
		<Stage color="#ffffff" dots={0}>
			<Camera {...cam}><Obsidian scene={app} patches={patches} /></Camera>
			{f < SWAP && <Made cam={{ ...cam, x: cam.x - START.x + STILL.x, y: cam.y - START.y + STILL.y }} />}
			<Cursor {...hand} kind="hand" size={104} />
		</Stage>
	);
};
export const S12: React.FC = () => <Ready><Shot /></Ready>;
