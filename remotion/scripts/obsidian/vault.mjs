/**
 * vault.mjs - the demo vault of the film: its notes and its callouts.
 *
 *   node scripts/obsidian/vault.mjs     write everything (and reload the plugin if the film's Obsidian runs)
 *
 * Only obsidian/Notes is written.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { endpoint, root } from "./launch.mjs";

const vault = path.join(root, "obsidian/Notes");

/** Preset colours of the plugin, light and dark (src/utils/colorPalettes.ts). */
const PALETTE = {
	blue: ["#086ddd", "#027aff"], cyan: ["#00bfbc", "#53dfdd"], green: ["#08b94e", "#44cf6e"], orange: ["#ec7500", "#e9973f"], red: ["#e93147", "#fb464c"],
	purple: ["#7852ee", "#a882ff"], coral: ["#ff5722", "#ff8a65"], yellow: ["#e0ac00", "#e0de71"], teal: ["#00bfa5", "#00bfa5"], sky: ["#039be5", "#4fc3f7"],
	indigo: ["#3949ab", "#9fa8da"], grape: ["#9c27b0", "#ce93d8"], plum: ["#6a1b9a", "#ab47bc"], pink: ["#e91e63", "#f48fb1"], brown: ["#795548", "#a1887f"],
};
/** id, name, Lucide icon, preset. The same cast as src/lib/cast.ts. */
const CAST = [
	["deadline", "Deadline", "flag", "red"], ["decision", "Decision", "gavel", "grape"], ["idea", "Idea", "lightbulb", "yellow"], ["travel", "Travel", "plane", "teal"],
	["meeting", "Meeting", "users", "sky"], ["win", "Win", "party-popper", "green"], ["reading", "Reading", "book-open", "plum"], ["mark", "Mark", "highlighter", "yellow"],
	["project", "Project note", "folder-kanban", "purple"], ["recipe", "Recipe", "chef-hat", "coral"], ["health", "Health", "heart-pulse", "pink"], ["budget", "Budget", "wallet", "indigo"],
	["garden", "Garden", "sprout", "green"], ["music", "Playlist", "headphones", "plum"], ["coffee", "Break", "coffee", "brown"],
];
/** The film's own title callout (S04). It joins the others only while it is needed. */
export const STUDIO = ["studio", "Callout Studio", "paintbrush", "purple"];
export const definition = ([id, displayName, icon, palette]) => ({
	id, displayName, icon: { type: "lucide", value: `lucide-${icon}` }, colorLight: PALETTE[palette][0], colorDark: PALETTE[palette][1], paletteId: palette,
	foldable: false, defaultFolded: false, builtIn: false, source: "user", customized: true,
});
export const callouts = CAST.map(definition);

/** S07: a palette of one's own, from coral to lilac, exactly as the palette editor stores it, and a callout that wears it. */
export const SUNSET = {
	id: "cp-film-sunset", name: "Sunset", colorLight: "#cc644f", colorDark: "#ff7d63", bgColorLight: "#ffe2dd", bgColorDark: "#4e312c", textColorLight: "#1a1a1a", textColorDark: "#e0e0e0", bgIntensity: 0.22, baseColor: "#ff7d63",
	bgGradient: { angleDeg: 135, toColorLight: "#f0e0fe", toColorDark: "#3f2f4d", textToColorLight: "#aa67e1", textToColorDark: "#bd72fa" },
};
export const EVENING = {
	id: "evening", displayName: "Evening", icon: { type: "lucide", value: "lucide-sunset" }, colorLight: SUNSET.colorLight, colorDark: SUNSET.colorDark, bgColorLight: SUNSET.bgColorLight, bgColorDark: SUNSET.bgColorDark, bgGradient: SUNSET.bgGradient,
	foldable: false, defaultFolded: false, builtIn: false, source: "user", paletteId: SUNSET.id, customized: true,
};
/** S08: "your own images" (scripts/data/pictures.mjs). */
export const pictures = JSON.parse(readFileSync(path.join(root, "src/data/pictures.json"), "utf8"));
/** S11: a shortcut the user made. */
export const WRAP = { id: "film-wrap", calloutId: "project", role: "regular", action: "wrap" };

export const NOTES = {
	"Projects/Launch plan.md": `# [!project] Spring launch

> [!project] Scope
> Ship the first milestone this month.

The page, the video and the mail go out on the same day.

## [!deadline] Dates
Testing starts on the 14th. We go live on **March 3**.

> [!deadline] Send the deck by Friday
> Maya needs it before the review.

## [!decision] What we decided
One landing page, and [!win]{three short videos}. Everything else waits.

## [!idea] Ideas to try
- A countdown on the home page
- Ask five readers for a quote

## [!budget] Costs
Printing is the big one. Ask for a second offer.
`,
	"Projects/Website refresh.md": `New home page, same address.

- [x] Collect the old photos
- [ ] Rewrite the about page
- [ ] Test on a small phone

> [!decision] No carousel
> One good picture says more.
`,
	"Meetings/Design review.md": `Tuesday, 10:00. Maya, Noam and Dana.

- The new icons read well at small sizes
- Buttons need more contrast
- Next round on Thursday
- Dana collects the open questions

> [!project] Follow-up
> Add the revised icons to the next milestone.

> [!meeting] Next time
> Thursday at 11, in the small room.
`,
	"Meetings/Weekly sync.md": `- Maya leads the new home page
- Testing starts on the 14th
- Send the deck by Friday
- Noam is away next week

> [!meeting] Thursday at 11
> Bring the numbers from last month.
`,
	"Inbox/Ideas.md": `What if the map was the menu?
Paint the balcony blue.

> [!project] Pilot checklist
> Keep the scope small and measurable.

> [!idea] A podcast of first sentences
> One book, one line, one minute.
`,
	"Daily/Sunday.md": `Rain all day, and a very good soup.

> [!win] The first draft is done
`,
	"Reading/Book notes.md": `> [!reading] Chapter 4
> A habit needs a place more than it needs a time.

> [!question] Does it work for a small flat?
`,
	"Recipes/Sunday bread.md": `Mix at night, shape in the morning.

> [!recipe] For one loaf
> 500 g flour, 350 g water, 10 g salt and a spoon of starter.

> [!mark] Keep the oven closed for the first 20 minutes
`,
	"Travel/Lisbon.md": `Four days, one small suitcase.

> [!travel] Flight at 07:40, gate 12
> Be there by half past five. The passports are in the blue bag.

- Day 1: Alfama on foot, dinner by the river
- Day 2: the tile museum
- Day 3: the coast, if the sun is out
`,
	"Travel/Packing list.md": `- [x] Chargers
- [x] Rain jacket
- [ ] The good camera
- [ ] A book for the plane
`,
	"To do.md": `- [x] Water the plants
- [x] Pay the phone bill
- [ ] Book the dentist
- [ ] Return the library books
- [ ] Fix the bike
- [ ] Buy a birthday card
`,
};

/** Put the notes of a running film Obsidian back to what NOTES says, whatever a take did to them. */
export const restore = (page) => page.evaluate(async (notes) => {
	for (const f of app.vault.getMarkdownFiles()) if (!(f.path in notes)) await app.vault.delete(f, true);
	for (const [file, text] of Object.entries(notes)) {
		const f = app.vault.getAbstractFileByPath(file);
		if (!f) await app.vault.create(file, text);
		else if ((await app.vault.read(f)) !== text) await app.vault.modify(f, text);
	}
}, NOTES);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	for (const [file, text] of Object.entries(NOTES)) {
		mkdirSync(path.dirname(path.join(vault, file)), { recursive: true });
		writeFileSync(path.join(vault, file), text);
	}
	const dot = path.join(vault, ".obsidian");
	writeFileSync(path.join(dot, "plugins/callout-studio/data.json"), JSON.stringify({ callouts, settings: { language: "en", welcomeSeen: true, quickInsertSource: "all", userImages: pictures, customCommands: [WRAP] }, version: 5 }, null, 2));
	// Inter for the whole app, the film's font, through Obsidian's own snippets folder.
	mkdirSync(path.join(dot, "snippets"), { recursive: true });
	writeFileSync(path.join(dot, "snippets/film.css"), `body { --font-interface-theme: "Inter"; --font-text-theme: "Inter"; }\n`);
	writeFileSync(path.join(dot, "appearance.json"), JSON.stringify({ theme: "moonstone", accentColor: "", nativeMenus: false, showRibbon: true, enabledCssSnippets: ["film"] }, null, 2));
	writeFileSync(path.join(dot, "app.json"), JSON.stringify({ livePreview: true, showInlineTitle: true, readableLineLength: true, showLineNumber: false, promptDelete: false, spellcheck: false, settingsPopoutWindow: false }, null, 2));
	console.log(`${Object.keys(NOTES).length} notes, ${callouts.length} callouts`);
	if (await endpoint()) {
		const { connect } = await import("./cdp.mjs");
		const { browser, page, pages } = await connect();
		for (const p of pages) if (p !== page) await p.close();
		await page.evaluate(() => location.reload());
		await page.waitForFunction(() => globalThis.app?.workspace?.layoutReady && app.plugins.plugins["callout-studio"]?.registry, null, { timeout: 30000 });
		console.log(await page.evaluate(() => ({ callouts: app.plugins.plugins["callout-studio"].registry.getAll().length, files: app.vault.getMarkdownFiles().length })));
		await browser.close();
	}
}
