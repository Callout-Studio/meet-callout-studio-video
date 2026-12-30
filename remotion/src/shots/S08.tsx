import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { Camera, Stage } from "../film/Camera";
import { Cursor } from "../film/Cursor";
import { Glyph, IconWall, Picture, wallCells, type WallCell, type WallKey } from "../film/Icons";
import { Window } from "../film/Window";
import { clamp, ease, lerp, pop, ramp } from "../lib/motion";
import { Ready } from "../lib/Ready";
import { cut } from "../obsidian/cut";
import { scene } from "../obsidian/library";
import { Obsidian, type Patch } from "../obsidian/Obsidian";
import { film } from "../theme";
import { beat, SHOTS } from "../timing";
import { HAIR, HELD } from "./S01";
import { Evening, SPOT } from "./S07";

/**
 * The last picture of S07, its lens of night closed: the picker opens out of its callout's icon.
 * Not with Remotion's Freeze: that never goes past the length of the shot on screen, and S07 is
 * longer than S08, so it showed an earlier frame, with the lens still open.
 */
const Before: React.FC = () => <Evening at={SHOTS.S07.durationInFrames - 1} />;
const ALONE: Patch[] = [{ on: ".app-container, .modal-container:not(.cs-modal-stacked), .modal-bg", style: { display: "none" } }];

/**
 * S08. The icon window grows out of the callout's icon. He picks the rocket: it trembles, takes
 * off out of its tile and comes back from below. He opens Choose source: the list rolls down, the interface gives way, the chosen
 * tile grows, and icons fill the screen. Every time a library's name lights up,
 * every icon is drawn again by that library, and at last by the user's own pictures. In the tile
 * the old picture takes off, and the new one comes after it.
 */
/** The names light up one after another, each for equally long: when, and its row in the real list (0 is All sources). */
/** How much longer the picked rocket has the picture for itself. Everything after it is counted with `late`. */
const SHOW = 16, late = (n: number) => beat(n) + SHOW;
const FIRST_LIT = late(3.85), STEP = 39;
const LIT: [WallKey, number, number][] = (["lucide", "tabler", "material", "emoji", "octicons", "fa", "rpg", "simple", "own"] as const).map((key, i) => [key, FIRST_LIT + i * STEP, i + 1]);
const BURST = 4.05;
/** When the last name has had its turn and everything flies out. The shot is cut here: S09 plays the way out itself, while it opens the tile. */
export const LEAVE = FIRST_LIT + LIT.length * STEP;
/** When the picked rocket begins to tremble, and when it takes off. */
const TREMBLE = 62, GO = 78;
export const stills = { picker: TREMBLE - 2, launch: GO + 5, sources: late(3.92), lucide: LIT[0][1] + 31, change: LIT[2][1] + 5, emoji: LIT[3][1] + 34, rpg: LIT[6][1] + 34, simple: LIT[7][1] + 34, own: LEAVE - 1 };

// Measured in the picker's window (scripts/measure.mjs picker-sources …). The grid is rolled a little further, to whole rows.
const ROLL = 17, TILE = { x: 607.1, y: 481.4 - ROLL, size: 42 }, SOURCE = { x: 462, y: 217 }, LIST = { x: 289, y: 234.4, w: 320, h: 516 };
const ROW = [[261.4, 41.8], [342.1, 41.8], [383.9, 57.4], [441.3, 57.4], [498.7, 41.8], [540.5, 41.8], [582.3, 41.8], [624, 41.8], [665.8, 41.8], [707.6, 41.8]].map(([y, h]) => ({ y: y - LIST.y, h }));
/** Where things end up: the list on the left, starting with All sources, and the tile in the middle of the rest. */
const END = { x: 44, y: -17, zoom: 2.55 }, MID = { x: 1394, y: 540, size: 424 };
/** The list rolls on until the lit name is a little above the middle, but never past its last row. */
const rolled = (row: number) => clamp(470 - (ROW[row].y + ROW[row].h / 2) * END.zoom, -373, END.y);
/** The wall leaves a clearing for the tile. */
const clearing = (c: { col: number; row: number }) => c.col >= 2 && c.col <= 5 && c.row >= 2 && c.row <= 5;
const cells = wallCells({ behind: (c) => clearing(c) || c.col < 0 }).filter((c) => c.col >= 0 && !clearing(c));

/** One picture leaves the tile to the upper right, the way the rocket points, and the next one follows from the lower left. Places in sizes of the tile: 0 is its middle. `back` is how far the first one has drawn back before. */
const FAR = 0.92, BACK = 0.06;
const change = (f: number, from: WallKey, to: WallKey, back = 0): [WallKey, number][] => [
	...(f < 9 ? [[from, lerp(-back, FAR, ramp(f, 0, 9, ease.in))] as [WallKey, number]] : []),
	...(f >= 3 ? [[to, FAR * (pop(f, 3, { damping: 17, stiffness: 170 }) - 1)] as [WallKey, number]] : []),
];
const Tile: React.FC<{ pictures: [WallKey, number][]; size: number; shake?: number }> = ({ pictures, size, shake = 0 }) => {
	const g = size * 0.56, lift = ramp(size, 90, 110, ease.linear);
	return (
		<div style={{ width: size, height: size, borderRadius: size * lerp(0.1, 0.2, ramp(size, 180, 200, ease.linear)), background: film.accentButton, boxShadow: `0 ${size * 0.061}px ${size * 0.165}px rgba(80,50,180,${0.34 * lift}), 0 4px 14px rgba(80,50,180,${0.22 * lift})`, position: "relative", overflow: "hidden" }}>
			{pictures.map(([source, at], i) => (
				<div key={i} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: at || shake ? `translate(${(at + shake) * size}px, ${(shake - at) * size}px)` : undefined }}>
					{source === "own" ? <Picture i={0} size={size * 0.7} /> : <Glyph lib={source} i={0} size={source === "emoji" ? g * 1.16 : g} color="#fff" stroke={1.9} />}
				</div>
			))}
		</div>
	);
};

/** `bare` leaves out what S09 draws itself from the cut on: the tile and the hand. */
export const Gallery: React.FC<{ at?: number; bare?: boolean }> = ({ at, bare }) => {
	const own = useCurrentFrame(), f = at ?? own, b = (n: number) => beat(n);
	const list = useMemo(() => cut(scene("picker-sources"), ".cs-combobox-popup", { nth: 2, w: LIST.w, h: LIST.h }), []);

	// The picker grows out of the icon, solid, the last picture of S07 goes, and only then the app comes in behind: no words over words.
	const arrive = ramp(f, 0, 26, ease.camera), behind = ramp(f, 22, 18, ease.soft);
	const picked = f >= b(1.2), jump = pop(f, b(1.2), { damping: 12, stiffness: 210 });
	// The hand clicks Choose source: the list opens, the picker is gone at once, and only then the list walks to its place.
	const open = ramp(f, late(2.62), 30, ease.inOut), gone = ramp(f, late(2.95), 15, ease.soft), settle = ramp(f, late(3.1), 34, ease.camera);
	const push = ramp(f, b(0.2), b(1.45), ease.camera), away = ramp(f, late(1.98), b(0.6), ease.camera), creep = 1 + 0.02 * ramp(f, b(1), late(1.4), ease.linear);
	const cam = { x: lerp(560, 600, away), y: lerp(lerp(452, 467, push), 370, away), zoom: lerp(lerp(1.72, 3, push), 2.2, away) * creep, rotate: HAIR };
	const see = (x: number, y: number) => ({ x: 960 + (x - cam.x) * cam.zoom, y: 540 + (y - cam.y) * cam.zoom });

	// Which name is lit, and which one was before it.
	const now = Math.max(0, LIT.findLastIndex(([, at]) => f >= at)), [source, since, row] = LIT[now], [before, , rowBefore] = LIT[Math.max(0, now - 1)];
	const lit = f >= FIRST_LIT;
	const top = lerp(rolled(rowBefore), rolled(row), ramp(f, since - 4, 24, ease.inOut)), rowY = rolled(row) + (ROW[row].y + ROW[row].h / 2) * END.zoom;
	/** The new drawings start at the lit name and are everywhere a third of a second later. */
	const reach = (c: WallCell) => Math.hypot(c.x - END.x - LIST.w * END.zoom, c.y - rowY) / 1500, turned = (c: WallCell) => ramp(f, since - 2 + reach(c) * 13, 9, ease.linear);

	const from = see(LIST.x, LIST.y), listAt = { x: lerp(from.x, END.x, settle), y: lerp(from.y, top, settle), k: lerp(cam.zoom, END.zoom, settle) };
	// The chosen tile jumps out of the grid, so that the hand cannot hide it; it steps aside when the list opens.
	const tileFrom = see(TILE.x, TILE.y), step = ramp(f, late(2.46), 50, ease.camera), grow = pop(f, late(2.85), { damping: 17, stiffness: 95 });
	const tile = { x: lerp(tileFrom.x, MID.x, step), y: lerp(tileFrom.y, MID.y, step), size: lerp(TILE.size * lerp(1, 1.7, jump) * cam.zoom, MID.size, grow) * (lit ? 1 + 0.05 * Math.sin(Math.PI * Math.min(1, (f - since) / 14)) : 1) };

	// The rocket draws back a little, trembles more and more in an even beat of four frames, and takes off from there; from then on every library's picture leaves the same way when its turn is over.
	const shake = 0.014 * ramp(f, TREMBLE + 4, 12, ease.in) * (1 - ramp(f, GO, 4, ease.linear)) * Math.sin(((f - TREMBLE) * Math.PI) / 2);
	const pictures: [WallKey, number][] = !lit ? (f < GO ? [["lucide", -BACK * ramp(f, TREMBLE + 2, GO - TREMBLE - 2, ease.inOut)]] : change(f - GO, "lucide", "lucide", BACK)) : now === 0 ? [[source, 0]] : change(f - since, before, source);

	const hand = (() => {
		const rest = { x: 2040, y: 700 }, rocket = see(TILE.x + 23, TILE.y + 21), field = see(SOURCE.x, SOURCE.y);
		const go = ramp(f, 14, 32, ease.camera), aside = ramp(f, b(1.2) + 6, 18, ease.inOut), up = ramp(f, late(1.98), 24, ease.camera);
		// After the click it makes room for the rocket, and then goes around it.
		const around = Math.sin(Math.PI * up);
		return { x: lerp(lerp(rest.x, rocket.x, go) + 150 * aside, field.x, up) + 160 * around, y: lerp(lerp(rest.y, rocket.y, go) + 96 * aside, field.y, up) - 60 * around, press: Math.max(ramp(f, b(1.2) - 5, 5) * (1 - ramp(f, b(1.2) + 3, 12)), ramp(f, late(2.6) - 5, 5) * (1 - ramp(f, late(2.6) + 3, 10))) };
	})();
	/** Whole rows, and the neighbours make room for the tile that jumps out. */
	const grid: Patch[] = [
		HELD,
		// The chosen tile has left its place in the grid; it is not there a second time.
		...(picked ? [{ on: ".icon-picker-grid > .is-selected", style: { visibility: "hidden" } } as Patch] : []),
		{ on: ".icon-picker-body", style: { transform: `translateY(${-ROLL}px)`, clipPath: "inset(5740px -20px -40px)" } },
		...(picked ? [{ on: ".icon-picker-grid", run: (el: HTMLElement) => {
			const all = [...el.children] as HTMLElement[], n = all.findIndex((c) => c.classList.contains("is-selected"));
			for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) all[n + dx + dy * 11]?.style.setProperty("transform", `translate(${dx * 6 * jump}px, ${dy * 6 * jump}px)`);
			return () => { for (const c of all) c.style.removeProperty("transform"); };
		} }] : []),
	];

	/** The app behind goes out of focus. While the picker still comes up, the app does not show it a second time. */
	const backdrop: Patch[] = [
		{ on: ".app-container, .modal-container:not(.cs-modal-stacked)", style: { filter: `blur(${2.4 * push}px)` } },
		...(behind < 1 ? [{ on: ".cs-modal-stacked .modal", style: { visibility: "hidden" } } as Patch] : []),
	];

	const litRow: Patch[] = [
		{ on: ".cs-combobox-popup, .cs-combobox-menu", style: { maxHeight: "none", height: "auto", overflow: "visible" } },
		{ on: ".cs-combobox-group-label", style: { position: "static" } },
		{ on: ".cs-combobox-group-label", nth: 0, style: { opacity: 1 - settle } },
		{ on: ".icon-picker-source-menu-item", remove: "is-active is-selected" },
		{ on: ".cs-combobox-check", style: { display: "none" } },
		{ on: ".icon-picker-source-menu-item .cs-source-desc", nth: -1, style: { whiteSpace: "nowrap" } },
		...(lit ? [
			{ on: ".icon-picker-source-menu-item", nth: row, style: { background: film.accentButton, color: "#fff" } },
			{ on: ".icon-picker-source-menu-item .cs-source-name, .icon-picker-source-menu-item .cs-source-desc, .icon-picker-source-menu-item .icon-picker-source-menu-item-emblem", style: (_: number, el: HTMLElement) => (el.closest(".icon-picker-source-menu-item")?.id.endsWith(`-${row}`) ? { color: "#fff", opacity: 1 } : null) },
		] : [{ on: ".icon-picker-source-menu-item", nth: 1, add: "is-active" }]),
		// Octicons' own emblem is a brand's mark; the film shows a neutral one.
		{ on: ".icon-picker-source-menu-item:nth-child(6) .icon-picker-source-menu-item-emblem", html: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="svg-icon"><path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>' },
	];

	// Once the interface is gone, everything around the tile keeps coming a little closer, until the cut.
	const closer = 1 + 0.03 * ramp(f, late(3.3), LEAVE + 44 - late(3.3), ease.linear);
	// The way out: the list is thrown to the left and the pictures away from the tile, the nearest first, while S09 opens the tile.
	const leave = ramp(f, LEAVE, 26, ease.in), gap = (c: WallCell) => Math.hypot(c.x - MID.x, c.y - MID.y), flung = (c: WallCell) => ramp(f, LEAVE + gap(c) / 130, 22, ease.in);
	return (
		<Stage>
			{f < 24 && <div style={{ position: "absolute", inset: 0, opacity: 1 - ramp(f, 8, 15, ease.linear) }}><Before /></div>}
			{gone < 1 && (
				<div style={{ position: "absolute", inset: 0, opacity: behind * (1 - gone), filter: gone > 0 ? `blur(${gone * 14}px)` : undefined, transform: `scale(${1 - gone * 0.05})` }}>
					<Camera {...cam}><Window scene={scene(picked ? "picker-chosen" : "picker")} patches={[...grid, ...backdrop]} /></Camera>
				</div>
			)}
			{behind < 1 && (
				<div style={{ position: "absolute", inset: 0, transformOrigin: `${SPOT.x}px ${SPOT.y}px`, transform: `scale(${lerp(0.02, 1, arrive)})` }}><Camera {...cam}><Obsidian scene={scene("picker")} background="none" patches={[...ALONE, ...grid]} /></Camera></div>
			)}
			<div style={{ position: "absolute", inset: 0, transformOrigin: `${MID.x}px ${MID.y}px`, transform: `scale(${closer})` }}>
				{f >= late(BURST) && (
					<IconWall cells={cells} from={before} to={source} turn={turned}
						look={(c) => {
							const p = pop(f, late(BURST) + reach(c) * 17, { damping: 15, stiffness: 260 }), out = flung(c), far = (900 * out) / Math.max(1, gap(c));
							return out < 1 ? { opacity: Math.min(1, p) * (source === "own" ? lerp(0.84, 1, turned(c)) : 0.84) * (1 - out * out), scale: p, dx: (c.x - MID.x) * far, dy: (c.y - MID.y) * far } : null;
						}} />
				)}
			</div>
			{open > 0 && (
				<div style={{ position: "absolute", left: listAt.x - leave * 1000, top: listAt.y, transformOrigin: "0 0", transform: `scale(${listAt.k})` }}>
					{/* The list rolls down from under its field, its last row first. */}
					<div style={{ width: LIST.w, height: LIST.h, transform: `translateY(${(open - 1) * LIST.h}px)`, clipPath: open < 1 ? `inset(${(1 - open) * LIST.h}px -40px -60px -40px)` : undefined }}>
						<Obsidian scene={list} background="none" patches={litRow} />
					</div>
				</div>
			)}
			{picked && !bare && <div style={{ position: "absolute", left: tile.x - tile.size / 2, top: tile.y - tile.size / 2 }}><Tile pictures={pictures} size={tile.size} shake={shake} /></div>}
			{!bare && <Cursor {...hand} kind="hand" size={104} opacity={1 - ramp(f, late(2.76), 10, ease.soft)} />}
		</Stage>
	);
};
export const S08: React.FC = () => <Ready><Gallery /></Ready>;
