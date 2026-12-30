import type { Scene } from "./Obsidian";
import type { TakeData } from "./Take";

const scenes = import.meta.webpackContext("./scenes", { regExp: /\.json$/ });
const takes = import.meta.webpackContext("./takes", { regExp: /\.json$/ });

/**
 * The note Monday is written in S01, so it stays in the list of files from then on. Most states
 * were caught in a vault without it: its row is the one of Sunday, right above it.
 */
const SUNDAY = /<div class="tree-item nav-file"><div class="tree-item-self nav-file-title[^>]*data-path="Daily\/Sunday\.md"[^>]*><div class="tree-item-inner nav-file-title-content">Sunday<\/div><\/div><\/div>/;
const ready = new Map<string, Scene>();
/** A state of the real app, by name (scripts/obsidian/scenes.mjs makes them). */
export const scene = (name: string): Scene => {
	const known = ready.get(name);
	if (known) return known;
	const s = scenes(`./${name}.json`) as Scene;
	const own = { ...s, html: s.html.includes("Daily/Monday.md") ? s.html : s.html.replace(SUNDAY, (row) => row.replaceAll("Sunday", "Monday").replace(" is-active", "") + row) };
	ready.set(name, own);
	return own;
};
/** Recorded typing, by name (scripts/obsidian/takes). */
export const take = (name: string) => takes(`./${name}.json`) as TakeData;
