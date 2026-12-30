import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { At, Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Window, windowShadow } from "../film/Window";
import { ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene } from "../obsidian/library";
import { Obsidian, type Patch, type Scene } from "../obsidian/Obsidian";
import { film, mix, tint } from "../theme";
import { beat } from "../timing";
import { BEAM } from "./S13";
import { LINE, Sheet } from "./S15";

/**
 * S14. The callouts of another plugin are pulled out of the line, all blue with a pencil. They
 * are imported, and the line comes back and crosses the note: behind it every one has its own
 * colour and icon, and no word has moved. Then the other notes: the app's own scan is pressed,
 * the line runs back over them, and the two callouts it finds light up, leave their notes and
 * are two new rows in the list. The list drops away, and behind it is the note of S15, all
 * orange already. It stands there alone.
 */
const b = beat;
const AT = { ask: b(0.8), go: b(2.05), sweep: b(2.2), notes: b(4.6), card: b(5.05), scan: b(6.4), beam: b(6.52), lift: b(8.4), close: b(10.8) };
export const stills = { line: 164, scan: 336 };

/** The imported note: how wide its column is, how close the camera, and what stands in the upper left corner. */
const NOTE = { w: 500, zoom: 2.78, left: 263, top: 260.5 }, LEAN = 33;
const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);
const note = (name: string): Scene => ({ ...scene(name), w: NOTE.w + 64, h: 1200, view: [NOTE.w + 64, 1200] });
const read = (name: string) => new DOMParser().parseFromString(`<body>${scene(name).html}</body>`, "text/html");

// ---- The notes the scan goes through ---------------------------------------------------------
/** A type the app does not know is a blue box with a pencil, called by its type. It goes in after line `at` of a note. */
const holding = (name: string, at: number, type: string, title: string, text: string): Scene => {
	const doc = read(name), line = doc.querySelectorAll(".mod-root .cm-content > .cm-line")[at], box = read("moved-before").querySelector(".mod-root .cm-callout")!;
	box.querySelector(".callout")!.setAttribute("data-callout", type);
	box.querySelector(".callout-title-inner")!.textContent = title;
	box.querySelector(".callout-content p")!.textContent = text;
	line.after(doc.createRange().createContextualFragment('<div class="cm-line" dir="ltr"><br></div>'), box);
	return { ...scene(name), html: doc.body.innerHTML };
};
/** The row of notes stands right beside the imported one, in the same world. */
const PAGE = { w: 370, h: 540, y: 222 }, SHELF = { x: 1068, y: 453, zoom: 2.15 };
const shelf = () => [
	{ x: 640, scene: holding("desk-lisbon-plain", 0, "movie", "Movie", "Something funny for the flight.") },
	{ x: 1026, scene: holding("desk-book-plain", 1, "quote-of-the-day", "Quote of the day", "A page a day is a book a year.") },
	{ x: 1412, scene: scene("desk-bread-plain") },
];
/** Where the two callouts stand in the world, and in them the middle of the icon and the left end of the title. */
const FOUND = [{ x: 672, y: 423.1 }, { x: 1058, y: 447.1 }], BOX = { w: 306, h: 100.8, icon: { x: 32, y: 22.4 }, title: { x: 44, y: 22.4 } };

// ---- The list of the settings ------------------------------------------------------------------
/** Laid out by the app so that its right side has the shape of the frame. */
const SMALL = { w: 824, h: 360 }, PANE = { x: 512, y: 180, zoom: 3.58 };
/** The list after the scan, and in it, by the alphabet, the four types that were imported before. */
const list = (): Scene => {
	const doc = read("scan-done"), moved = read("moved-after"), rows = [...doc.querySelectorAll(".cs-callout-row")], named = (r: Element) => r.querySelector(".cs-row-name")!;
	for (const [name, color] of [["Exam", "#e93147"], ["Homework", "#c96300"], ["Lab", "#00bfa5"], ["Lecture", "#3949ab"]]) {
		const id = name.toLowerCase(), row = rows[0].cloneNode(true) as HTMLElement, pale = mix("#ffffff", color, 0.18);
		row.setAttribute("style", `--cs-row-accent: ${color}; --cs-row-bg: ${pale};`);
		row.querySelector(".callout-studio-row-icon")!.innerHTML = moved.querySelector(`.callout[data-callout=${id}] .callout-icon`)!.innerHTML;
		named(row).textContent = name;
		row.querySelector(".cs-id-lone")!.textContent = `[!${id}]`;
		row.querySelectorAll<HTMLElement>(".cs-color-circle").forEach((c, i) => c.setAttribute("style", `background-color: ${i ? pale : color}`));
		rows.find((r) => named(r).textContent! > name)!.before(row);
	}
	return { ...scene("scan-done"), html: doc.body.innerHTML, ...SMALL, view: [SMALL.w, SMALL.h] };
};
/** How far the list is scrolled when it comes, and at the two new types; their rows, and the height of a row. */
const ROLL = { from: 330, found: 779 }, NEW = [13, 16], ROW = 52.5;
/** In a new row: the middle of the icon and the left end of the name, and the row's place in the window at ROLL.found. */
const IN = 20, CELL = { left: 274.2, w: 475.6, icon: { x: 306.2, y: 26.3 }, name: { x: 338.2, y: 16.5 }, y: [73.9, 231.6] };

const ALONE: Patch[] = [{ on: ".app-container, .modal-container:not(.cs-modal-stacked)", style: { display: "none" } }];
const tap = (f: number, at: number) => ramp(f, at - 5, 5) * (1 - ramp(f, at + 3, 11));
const Line: React.FC<{ x: number; lean?: number }> = ({ x, lean = 0 }) => <div style={{ position: "absolute", left: x - LINE / 2, width: LINE, top: -1000, height: 3080, background: film.accent, transformOrigin: "50% 1540px", transform: `rotate(${-lean}deg)` }} />;

const Shot: React.FC = () => {
	const f = useCurrentFrame(), notes = useMemo(shelf, []), types = useMemo(list, []);
	const boxes = useMemo(() => notes.slice(0, 2).map((n) => cut({ ...n.scene, w: PAGE.w, h: PAGE.h }, ".cm-callout .callout", { w: BOX.w + 100, h: BOX.h + 60 })), [notes]);
	const button = useMemo(() => ["types-scan", "scan-running"].map((n) => cut(scene(n), ".setting-item.mod-action", { w: 475.6, h: 76.5 })), []);

	// ---- The note and the line ------------------------------------------------------------
	const away = ramp(f, b(0.28), b(0.6), ease.camera), t = ramp(f, AT.sweep, b(2.3), ease.linear);
	// Quick from the right, slow while it goes through the titles, quick out to the left.
	const pace = (v: number) => v + (0.72 * (Math.sin(2 * Math.PI * (v - 0.097)) + Math.sin(2 * Math.PI * 0.097))) / (2 * Math.PI);
	const beam = f < AT.sweep ? lerp(BEAM.x, 2300, away) : lerp(2300, -420, pace(t)), lean = f < AT.sweep ? 0 : LEAN;
	const X = (y: number) => beam + (y - 540) * tan(lean), crossed = f >= AT.sweep;
	// From the imported note the camera goes on to the notes beside it.
	const pan = ramp(f, AT.notes, 46, ease.camera), creep = 1 + 0.016 * ramp(f, 0, AT.notes, ease.linear);
	const cam = {
		x: lerp(32 + (960 - NOTE.left) / NOTE.zoom, SHELF.x, pan), y: lerp(NOTE.top + 540 / NOTE.zoom, SHELF.y, pan),
		zoom: lerp(NOTE.zoom * creep, SHELF.zoom * (1 + 0.012 * ramp(f, AT.notes + 30, b(4), ease.linear)), pan),
	};
	const place = (x: number, y: number) => ({ x: 960 + (x - cam.x) * cam.zoom, y: 540 + (y - cam.y) * cam.zoom });
	const page: Patch[] = [{ on: ".status-bar, .view-header, .workspace-tab-header-container", style: { opacity: 0 } }];
	const drawn = (i: number) => (1 - ramp(f, 1 + Math.max(0, i - 1) * 5, 32)) * 520;

	// ---- The import window ------------------------------------------------------------------
	const shut = ramp(f, AT.go + 4, 16, ease.in), dim = ramp(f, AT.ask, 14, ease.soft) * (1 - ramp(f, AT.go + 5, 16, ease.soft));
	const dialog = { x: 560, y: 456, zoom: 2.42 * (1 + 0.012 * ramp(f, AT.ask, b(1.6), ease.linear)) };
	const see = (x: number, y: number) => ({ x: 960 + (x - dialog.x) * dialog.zoom, y: 540 + (y - dialog.y) * dialog.zoom });
	const asking: Patch[] = [
		...ALONE,
		{ on: ".cs-modal-stacked .modal-bg", style: { opacity: 0.85 * dim } },
		{ on: ".cs-modal-stacked .modal", style: { transform: `translateY(${560 * shut + 470 * (1 - ramp(f, AT.ask, 26))}px)` } },
		...(f > AT.go - 10 ? [{ on: ".cs-modal-stacked button", nth: 1, add: tap(f, AT.go) > 0.4 ? "ob-hover ob-active" : "ob-hover" }] : []),
	];

	// ---- The scan ---------------------------------------------------------------------------
	const scan = lerp(-60, 1990, ramp(f, AT.beam, AT.lift - AT.beam - 4, ease.linear)), scanning = f >= AT.beam;
	const pressing = tap(f, AT.scan), up = pop(f, AT.card, { damping: 20, stiffness: 150 }), down = ramp(f, AT.scan + 20, 22, ease.in);
	const CARD = { x: 1250, y: 956, k: 2.4 };

	// ---- The list ---------------------------------------------------------------------------
	const rise = ramp(f, AT.lift, 32, ease.camera), drop = ramp(f, AT.close, 26, ease.in), listed = rise > 0 && drop < 1;
	const roll = lerp(ROLL.from, ROLL.found, ramp(f, AT.lift + 2, 38, ease.camera));
	const fly = (i: number) => ramp(f, AT.lift + 5 + i * 10, 38, ease.camera), open = (i: number) => ramp(f, AT.lift + 8 + i * 8, 24, ease.camera);
	const quiet = 1 - 0.5 * ramp(f, AT.lift + 34, 20, ease.soft);
	const rows: Patch[] = [
		{ on: ".notice-container, .modal-header-button", style: { display: "none" } },
		{ on: ".modal", nth: 0, style: { borderRadius: 0 } },
		{ on: ".setting-page.vertical-tab-content", attrs: { "data-scroll-top": String(roll) }, run: (el) => { el.scrollTop = roll; } },
		{ on: ".cs-callout-row", style: (i) => { const n = NEW.indexOf(i), p = n < 0 ? 1 : open(n); return n < 0 ? { opacity: quiet } : p < 1 ? { height: ROW * p, minHeight: 0, paddingTop: 8 * p, paddingBottom: 8 * p, overflow: "hidden" } : {}; } },
		// A new row waits, empty, until its callout has landed in it.
		...NEW.flatMap((row, i): Patch[] => [
			{ on: `.cs-callout-row:nth-child(${row + 1} of .cs-callout-row) :is(.cs-row-name, .callout-studio-row-icon)`, style: { opacity: fly(i) < 1 ? 0 : 1 } },
			{ on: `.cs-callout-row:nth-child(${row + 1} of .cs-callout-row) :is(.setting-item-description, .setting-item-control)`, style: { opacity: ramp(f, AT.lift + 37 + i * 10, 10, ease.soft) } },
		]),
		{ on: ".cs-fallback-tag", style: (i) => ({ transform: `scale(${pop(f, AT.lift + 42 + i * 10, { damping: 12 })})` }) },
	];
	const inList = (x: number, y: number) => ({ x: 960 + (x - PANE.x) * PANE.zoom, y: 540 + (y - PANE.y) * PANE.zoom + 1130 * (1 - rise) + 1130 * drop });

	/** A callout that was found: it lights up behind the line, and later flies into its row, icon to icon and title to name. */
	const found = (i: number) => {
		const q = fly(i), at = place(FOUND[i].x + BOX.title.x, FOUND[i].y + BOX.title.y), from = place(FOUND[i].x, FOUND[i].y), right = from.x + BOX.w * cam.zoom;
		if (!scanning || scan < from.x || q === 1) return null;
		const lit = pop(f, Math.ceil(AT.beam + ((right + 60) / 2050) * (AT.lift - AT.beam - 4)), { damping: 14 }), rolling = roll - ROLL.found;
		const goal = inList(CELL.name.x, CELL.y[i] + CELL.name.y - rolling), k = lerp(cam.zoom * (1 + 0.05 * lit), PANE.zoom * (13 / 16), q);
		// The box grows out of its middle while it lights up.
		const grown = { x: at.x + (BOX.title.x - BOX.w / 2) * cam.zoom * 0.05 * lit, y: at.y + (BOX.title.y - BOX.h / 2) * cam.zoom * 0.05 * lit };
		const lift = Math.sin(Math.PI * q) * 60, x = lerp(grown.x, goal.x, q), y = lerp(grown.y, goal.y, q) - lift, fade = ramp(q, 0.9, 0.1, ease.linear);
		const icon = { x: ((CELL.icon.x - CELL.name.x) * PANE.zoom) / k - (BOX.icon.x - BOX.title.x), y: ((CELL.icon.y - CELL.name.y) * PANE.zoom) / k };
		// The box itself stretches until it is the row; only there, over the empty place, it fades.
		const slot = inList(CELL.left, CELL.y[i] - rolling), big = cam.zoom * (1 + 0.05 * lit);
		const box = { left: lerp(grown.x - BOX.title.x * big, slot.x, q), top: lerp(grown.y - BOX.title.y * big, slot.y, q) - lift, width: lerp(BOX.w * big, CELL.w * PANE.zoom, ramp(q, 0.3, 0.7, ease.linear)), height: lerp(BOX.h * big, ROW * PANE.zoom, q) };
		const words: Patch[] = [
			{ on: ".callout", style: { position: "absolute", left: IN, top: IN, width: BOX.w, margin: 0, background: "none", overflow: "visible" } },
			{ on: ".callout-content", style: { opacity: 1 - ramp(q, 0.03, 0.2, ease.linear) } },
			{ on: ".callout-icon", style: { transform: `translate(${icon.x * q}px, ${icon.y * q}px) scale(${lerp(1, 18 / 13, q)})` } },
			{ on: ".callout-icon svg", style: { color: mix("#086ddd", "#222222", q) } },
			{ on: ".callout-title-inner", style: { color: mix("#086ddd", "#222222", q), fontWeight: Math.round(lerp(600, 400, q)), whiteSpace: "nowrap" } },
		];
		return (
			<div key={i} style={{ position: "absolute", inset: 0, clipPath: scan < right + 40 ? `inset(0 ${1920 - scan}px 0 0)` : undefined }}>
				<div style={{ position: "absolute", ...box, borderRadius: lerp(4 * cam.zoom, 20, q), background: `rgba(230,240,252,${1 - fade})`, boxShadow: `0 0 0 5px ${tint(film.accent, 1 - fade)}, 0 ${20 * lit}px ${60 * lit}px rgba(31,27,46,${0.18 * lit * (1 - fade)})` }} />
				<div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${k}) translate(${-IN - BOX.title.x}px, ${-IN - BOX.title.y}px)` }}>
					<Obsidian scene={boxes[i]} className="look-stock" background="none" patches={words} />
				</div>
			</div>
		);
	};

	// ---- The hand ---------------------------------------------------------------------------
	const a = see(772, 504), s = { x: CARD.x + 150 * CARD.k, y: CARD.y + 8 * CARD.k };
	const come = ramp(f, b(0.95), 38, ease.camera), off = ramp(f, AT.go + 6, 18, ease.in);
	const reach = ramp(f, b(5.3), 42, ease.camera), gone = ramp(f, AT.scan + 12, 24, ease.in);
	const hand = f < b(4)
		? { x: lerp(1640, a.x, come) + 60 * off, y: lerp(1200, a.y, come) + 420 * off, press: tap(f, AT.go) }
		: { x: lerp(1760, s.x, reach) + 160 * gone, y: lerp(1210, s.y, reach) + 320 * gone, press: pressing };

	// ---- On to S15 ----------------------------------------------------------------------------
	const last = f >= AT.close;

	return (
		<Stage color={last ? film.bg : mix("#ffffff", film.bg, ramp(f, AT.notes, 16, ease.soft))} dots={last ? 1 : pan}>
			{pan < 1 && (
				<>
					{t < 1 && (
						<div style={{ position: "absolute", inset: 0, clipPath: crossed ? undefined : `inset(0 ${Math.max(0, 1920 - beam)}px 0 0)` }}>
							{/* The titles stand where the other icon will leave them: no word moves. */}
							<Camera {...cam}><Obsidian scene={note("moved-before")} className="look-stock" patches={[...page, { on: ".callout-title-inner", style: { marginLeft: 2.4 } }, { on: ".callout", style: (i) => (drawn(i) > 0 ? { transform: `translateX(${drawn(i)}px)` } : null) }]} /></Camera>
						</div>
					)}
					{crossed && (
						<div style={{ position: "absolute", inset: 0, background: t < 1 ? "#fff" : undefined, clipPath: t < 1 ? `polygon(${X(0)}px 0, 5000px 0, 5000px 1080px, ${X(1080)}px 1080px)` : undefined }}>
							<Camera {...cam}><div style={{ background: "#fff", boxShadow: pan > 0 ? windowShadow(Math.min(1, pan * 5)) : undefined }}><Obsidian scene={note("moved-after")} className="look-moved" patches={page} /></div></Camera>
						</div>
					)}
					{t < 1 && <Line x={beam} lean={lean} />}
					{f >= AT.ask && shut < 1 && <Camera {...dialog}><Obsidian scene={scene("import-source")} background="none" patches={asking} /></Camera>}
				</>
			)}

			{pan > 0 && rise < 1 && (
				<>
					<Camera {...cam}>
						{notes.map((n, i) => <At key={n.x} x={n.x + (i + 1) * 90 * (1 - ramp(f, AT.notes + 8 + i * 5, 44, ease.camera))} y={PAGE.y}><Window scene={n.scene} size={[PAGE.w, PAGE.h]} className="look-stock" patches={[{ on: ".status-bar", style: { display: "none" } }, ...(i < 2 && fly(i) > 0 ? [{ on: ".cm-callout", style: { visibility: "hidden" } } as Patch] : [])]} /></At>)}
					</Camera>
					{/* What the line has searched steps back. */}
					{scanning && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.max(0, scan), background: tint(film.bg, 0.66) }} />}
				</>
			)}

			{last && <Sheet look="now" />}
			{listed && (
				<div style={{ position: "absolute", inset: 0, transform: `translateY(${1130 * (1 - rise) + 1130 * drop}px)`, overflow: "hidden", borderRadius: `${34 * Math.min(1, (1 - rise + drop) * 12)}px ${34 * Math.min(1, (1 - rise + drop) * 12)}px 0 0`, background: "#fff", boxShadow: "0 0 90px rgba(31,27,46,.2)" }}>
					<Camera {...PANE}><Obsidian scene={types} patches={rows} /></Camera>
				</div>
			)}
			{[0, 1].map(found)}
			{scanning && scan < 1960 && <Line x={scan} />}
			{f >= AT.card && down < 1 && (
				<div style={{ position: "absolute", left: CARD.x, top: CARD.y + 330 * (1 - up) + 330 * down, transform: `translate(-50%, -50%) scale(${CARD.k * (1 - 0.012 * pressing)})`, width: 475.6, height: 76.5, borderRadius: 12, overflow: "hidden", background: "#fff", boxShadow: windowShadow(0.55) }}>
					<Obsidian scene={button[f >= AT.scan + 3 ? 1 : 0]} background="none" patches={f > AT.scan - 12 && f < AT.scan + 26 ? [{ on: ".mod-action", add: pressing > 0.4 ? "ob-hover ob-active" : "ob-hover" }] : []} />
				</div>
			)}
			{((f >= b(0.95) && off < 1 && f < b(4)) || (f >= b(5.3) && gone < 1)) && <Cursor {...hand} kind="hand" size={104} />}
		</Stage>
	);
};
export const S14: React.FC = () => <Ready><Shot /></Ready>;
