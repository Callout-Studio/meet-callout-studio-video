/**
 * record.mjs - real keystrokes in the real editor, kept one state per key.
 *
 *   node scripts/obsidian/record.mjs            every take in scripts/obsidian/takes
 *   node scripts/obsidian/record.mjs monday     only this one
 *
 * A take opens a note, types into it with the keyboard and writes down what
 * Obsidian shows after every key: half-typed syntax, brackets that close by
 * themselves, lists that go on, suggestion lists, and the callout at the moment
 * the caret leaves it. The film decides when each key falls (src/obsidian/Take.tsx).
 */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { drive } from "./app.mjs";
import { root } from "./launch.mjs";

/** Index of a string in a table, adding it when it is new. */
const table = () => { const list = [], at = new Map(); return { list, put: (s) => { if (!at.has(s)) { at.set(s, list.length); list.push(s); } return at.get(s); } }; };

export async function record(ob, name, { size, frame = { left: false, right: false, ribbon: false }, note, text = "", at = -1, theme = "light", watch = [], rename = false, without = [], cast = null, phone = false, plugin = true }, script) {
	const { page } = ob;
	if (phone) { let out; await ob.phone(async () => { out = await record(ob, name, { size, frame: null, note, text, at, theme, watch }, script); }); return out; }
	// The word counter at the bottom counts along in every take.
	if (frame && !watch.includes(".status-bar")) watch = [...watch, ".status-bar"];
	if (cast) await ob.cast(cast);
	if (!plugin) await ob.plugin(false);
	await ob.size(size[0], size[1], frame ? 2 : 3);
	if (frame) await ob.frame(frame);
	await ob.theme(theme);
	await page.evaluate(async (gone) => { for (const p of gone) { const f = app.vault.getAbstractFileByPath(p); if (f) await app.vault.delete(f, true); } }, without);
	await ob.note(note, { text, at });
	if (rename) {
		// The way Obsidian opens a note it has just made: the title selected, ready to be typed over.
		await page.evaluate(async (file) => { const leaf = app.workspace.getLeaf(false); await leaf.openFile(app.vault.getAbstractFileByPath(file), { active: true, state: { mode: "source", source: false }, eState: { rename: "all" } }); }, note);
		await ob.settle(350);
	}
	const lines = table(), bits = table(), lists = table(), states = [], marks = {};
	const take = async (key) => {
		await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
		await ob.wait(18);
		const s = await page.evaluate((w) => film.state(w), watch);
		states.push({
			k: key, l: s.lines.map(lines.put), ...(s.caret ? { c: s.caret } : {}), ...(s.marks.length ? { m: s.marks } : {}),
			...(s.list ? { p: lists.put(JSON.stringify(s.list)) } : {}),
			...(watch.length ? { w: watch.map((x) => (s.watch[x] == null ? -1 : bits.put(s.watch[x]))) } : {}),
		});
		return s;
	};
	let last = await take("");
	const scene = await page.evaluate(() => {
		for (const el of document.querySelectorAll(".suggestion-container")) el.setAttribute("data-film-skip", "");
		return film.snap("body");
	});
	const rec = {
		ob, page,
		/** Type letter by letter; a line break presses Enter. */
		type: async (s) => { for (const ch of s) { if (ch === "\n") await page.keyboard.press("Enter"); else await page.keyboard.type(ch); last = await take(ch); } return rec; },
		press: async (key, times = 1) => { for (let i = 0; i < times; i++) { await page.keyboard.press(key); last = await take(`<${key}>`); } return rec; },
		/** Put the caret somewhere with a click: an offset, or right after a piece of text. */
		click: async (where, side = "after") => {
			await page.evaluate(([w, s]) => { const cm = app.workspace.activeEditor.editor.cm, doc = cm.state.doc.toString(); const i = typeof w === "number" ? (w < 0 ? doc.length + 1 + w : w) : doc.indexOf(w) + (s === "after" ? w.length : 0); cm.dispatch({ selection: { anchor: i } }); cm.focus(); }, [where, side]);
			last = await take("<click>"); return rec;
		},
		select: async (what) => { await page.evaluate((w) => { const cm = app.workspace.activeEditor.editor.cm, i = cm.state.doc.toString().indexOf(w); cm.dispatch({ selection: { anchor: i, head: i + w.length } }); cm.focus(); }, what); last = await take("<select>"); return rec; },
		/** Run something in the app, then keep the result as one state. */
		run: async (fn, arg, key = "<run>") => { await page.evaluate(fn, arg); await ob.settle(120); last = await take(key); return rec; },
		wait: async (ms) => { await ob.wait(ms); states.pop(); last = await take(states.at(-1)?.k ?? ""); return rec; },
		mark: (label) => { marks[label] = states.length - 1; return rec; },
		get text() { return last.text; },
	};
	await script(rec);
	if (!plugin) await ob.plugin(true);
	if (cast) await ob.cast(null);
	const out = { scene, watch, lines: lines.list, bits: bits.list, lists: lists.list.map((s) => JSON.parse(s)), states, marks };
	const file = path.join(root, "src/obsidian/takes", `${name}.json`);
	mkdirSync(path.dirname(file), { recursive: true });
	writeFileSync(file, JSON.stringify(out));
	if (process.env.SHOTS) await ob.shot(path.join(process.env.SHOTS, `take-${name}.png`));
	console.log(`${name.padEnd(18)} ${states.length} states, ${lines.list.length} lines, ${Math.round(JSON.stringify(out).length / 1024)} KB   ${JSON.stringify(marks)}`);
	return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const dir = path.join(root, "scripts/obsidian/takes"), wanted = process.argv.slice(2);
	const all = readdirSync(dir).filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4));
	const { restore } = await import("./vault.mjs");
	await drive(async (ob) => {
		for (const name of wanted.length ? wanted : all) {
			const { options, default: script } = await import(pathToFileURL(path.join(dir, `${name}.mjs`)));
			await record(ob, name, options, script);
			await restore(ob.page);
			await ob.tidy();
		}
		await ob.theme("light");
	});
}
