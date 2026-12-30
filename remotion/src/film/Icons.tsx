import type { CSSProperties } from "react";
import libraries from "../data/libraries.json";
import ownPictures from "../data/pictures.json";
import { HEIGHT } from "../timing";
import { film } from "../theme";
import { clamp, seeded } from "../lib/motion";

interface Drawn { n: string; w: number; h: number; b: string }
interface Library { name: string; icon: string; paint: string; credit: string; url: string; icons: Drawn[] }
export type LibraryKey = "lucide" | "tabler" | "material" | "emoji" | "octicons" | "fa" | "rpg" | "simple";
export const LIBRARIES = libraries as unknown as Record<LibraryKey, Library>;
/** The same place shows the same thing in every library, so all of them turn over the same number of icons. */
export const PLACES = Math.min(...Object.values(LIBRARIES).map((l) => l.icons.length));

const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** One icon of a library, drawn by that library. Number 0 is its rocket (swords in RPG Awesome, Obsidian's mark in Simple Icons). */
export const Glyph: React.FC<{ lib: LibraryKey; i: number; size: number; color?: string; stroke?: number; style?: CSSProperties }> = ({ lib, i, size, color = film.ink, stroke = 2, style }) => {
	const { icons, paint } = LIBRARIES[lib], g = icons[wrap(i, PLACES)], big = Math.max(g.w, g.h);
	return (
		<svg width={(size * g.w) / big} height={(size * g.h) / big} viewBox={`0 0 ${g.w} ${g.h}`} strokeLinecap="round" strokeLinejoin="round"
			fill={paint === "fill" ? color : "none"} {...(paint === "stroke" ? { stroke: color, strokeWidth: stroke } : {})} style={{ display: "block", overflow: paint === "color" ? "hidden" : "visible", ...style }} dangerouslySetInnerHTML={{ __html: g.b }} />
	);
};

/** "Your own images": the sixteen little pictures drawn for the film. Number 0 is my rocket. */
export const PICTURES = (ownPictures as { name: string; svg: string }[]).map((p) => p.svg);
export const Picture: React.FC<{ i: number; size: number; style?: CSSProperties }> = ({ i, size, style }) => (
	<div style={{ width: size, height: size, ...style }} dangerouslySetInnerHTML={{ __html: PICTURES[i % PICTURES.length].replace(/^<svg([^>]*)>/, (_, a: string) => `<svg${a.replace(/\s(width|height)="[^"]*"/g, "")} width="100%" height="100%">`) }} />
);

export interface WallCell { i: number; x: number; y: number; col: number; row: number }
/**
 * The cells of a wall that covers the frame. `x0` is where column 0 starts. Cells that
 * `behind` says are covered get their icons last, so nothing on view appears twice.
 */
export const wallCells = ({ pitch = 131.5, x0 = 868, rows = 8, seed = 4, behind = () => false }: { pitch?: number; x0?: number; rows?: number; seed?: number; behind?: (c: Omit<WallCell, "i">) => boolean } = {}): WallCell[] => {
	const spots: Omit<WallCell, "i">[] = [], first = -Math.ceil(x0 / pitch), last = Math.ceil((1920 - x0) / pitch) - 1, dy = HEIGHT / rows, rand = seeded(seed);
	for (let col = first; col <= last; col++) for (let row = 0; row < rows; row++) spots.push({ x: x0 + (col + 0.5) * pitch, y: (row + 0.5) * dy, col, row });
	const seen = spots.filter((c) => !behind(c)), deck = [...seen.map((c, n) => ({ c, n, r: rand() })), ...spots.filter(behind).map((c, n) => ({ c, n: n + seen.length, r: 2 + rand() }))].sort((a, b) => a.r - b.r);
	return deck.map(({ c }, n) => ({ ...c, i: (n % (PLACES - 1)) + 1 }));
};

/** What a wall shows: a library, or the sixteen own pictures. Number 0 of them is left for the tile, and the same one never stands closer than four cells to itself. */
export type WallKey = LibraryKey | "own";
const ownAt = ({ col, row }: WallCell) => 1 + wrap(col + 4 * row, PICTURES.length - 1);
/**
 * Icons across the whole screen. `turn(cell)` says how far a cell is on its way from
 * `from` to `to` (0 to 1); `look(cell)` may hide, move or grow it.
 */
export const IconWall: React.FC<{ cells: WallCell[]; from: WallKey; to: WallKey; turn?: (c: WallCell) => number; look?: (c: WallCell) => { opacity?: number; scale?: number; dx?: number; dy?: number } | null; size?: number; color?: string }> = ({ cells, from, to, turn = () => 1, look, size = 62, color = film.ink }) => (
	<>
		{cells.map((c) => {
			const own = look?.(c); if (own === null) return null;
			const q = clamp(turn(c)), lib = q < 0.5 ? from : to, fat = lib === "own" ? 1.38 : lib === "emoji" ? 1.18 : lib === "rpg" ? 1.12 : 1;
			const s = size * fat, k = (own?.scale ?? 1) * (1 - Math.sin(Math.PI * q) * 0.45);
			return (
				<div key={`${c.col}.${c.row}`} style={{ position: "absolute", left: c.x + (own?.dx ?? 0) - s / 2, top: c.y + (own?.dy ?? 0) - s / 2, width: s, height: s, display: "flex", alignItems: "center", justifyContent: "center", opacity: own?.opacity ?? 1, transform: `scale(${k})` }}>
					{lib === "own" ? <Picture i={ownAt(c)} size={s} /> : <Glyph lib={lib} i={c.i} size={s} color={color} stroke={1.9} />}
				</div>
			);
		})}
	</>
);
