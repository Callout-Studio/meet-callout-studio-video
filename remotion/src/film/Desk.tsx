import type { ReactNode } from "react";
import type { Patch, Scene } from "../obsidian/Obsidian";
import type { TakeData } from "../obsidian/Take";
import { At } from "./Camera";

/**
 * The desk of S01, and again of S18: four notes, always in the same places, so the
 * second time only their looks have changed. In frame pixels at camera (960, 540), zoom 1.
 */
export type NoteKey = "monday" | "weekly" | "ideas" | "todo";
export interface Place { x: number; y: number; k: number; turn: number; z: number }
export const DESK: Record<NoteKey, Place> = {
	monday: { x: -356, y: -132, k: 1.4, turn: 0, z: 1 },
	ideas: { x: 1000, y: 58, k: 1.3, turn: 0, z: 2 },
	todo: { x: 1510, y: 200, k: 1.62, turn: 0, z: 3 },
	weekly: { x: 166, y: 300, k: 1.86, turn: 0, z: 4 },
};
/** How large the windows on the desk are, in the app's own pixels. */
export const SIZES: Partial<Record<NoteKey, [number, number]>> = { monday: [1100, 620], weekly: [460, 400] };
/** Before the plugin is installed, its button is not in the ribbon yet. */
export const BEFORE: Patch[] = [{ on: '[aria-label="Quick insert block callout"]', style: { display: "none" } }];
/** The page of the phone, as high as it is needed here. Its letters are a little larger, as with Obsidian's own setting "Font size". */
export const onPhone = (scene: Scene, h = 900): Scene => ({ ...scene, h, view: [393, h], style: scene.style.replace("--font-text-size: 16px", "--font-text-size: 18px") });
/** The counter in the status bar never goes back while words are only added: two states were caught before the app had counted. */
export const counted = (take: TakeData): TakeData => {
	const bar = take.watch.indexOf(".status-bar"), letters = (bit: number) => Number(/([\d,]+) characters/.exec(take.bits[bit])?.[1] ?? 0);
	let best = -1;
	return { ...take, states: take.states.map((s) => {
		if (!s.w || bar < 0) return s;
		if (best < 0 || letters(s.w[bar]) >= letters(best)) best = s.w[bar];
		return { ...s, w: s.w.map((bit, i) => (i === bar ? best : bit)) };
	}) };
};
export const Desk: React.FC<{ note: (key: NoteKey) => ReactNode; move?: (key: NoteKey, place: Place) => Partial<Place> & { opacity?: number } }> = ({ note, move }) => (
	<>
		{(Object.keys(DESK) as NoteKey[]).map((key) => {
			const p = { opacity: 1, ...DESK[key], ...move?.(key, DESK[key]) };
			return <At key={key} x={p.x} y={p.y} scale={p.k} rotate={p.turn} z={p.z} opacity={p.opacity}>{note(key)}</At>;
		})}
	</>
);
