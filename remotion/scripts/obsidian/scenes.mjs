/**
 * scenes.mjs - every window of the app the film shows, taken from the running Obsidian.
 *
 *   node scripts/obsidian/scenes.mjs                 all of them
 *   node scripts/obsidian/scenes.mjs create picker   only these groups
 *   SHOTS=folder node scripts/obsidian/scenes.mjs …  also real screenshots, to compare with
 *
 * A group is one visit to a part of the app; it may keep several states. Whole
 * windows are 1120 x 700, so their text is large on screen; windows that open a
 * dialog are taller, so the dialog is complete.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drive } from "./app.mjs";
import { look } from "./css.mjs";
import { DESK, plain, special } from "./desk.mjs";
import { EVENING, SUNSET, restore } from "./vault.mjs";

const TALL = [1120, 900];
const LAST = ".modal-container:last-of-type";
const keep = async (ob, name, selector) => { await ob.save(name, selector); if (process.env.SHOTS) await ob.shot(path.join(process.env.SHOTS, `${name}.png`)); };
/** Move a slider or a colour field the way a person does. */
const set = (ob, selector, value, nth = 0) => ob.run(([s, v, n]) => { const input = [...document.querySelectorAll(s)].at(n); input.value = v; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); }, [selector, value, nth]).then(() => ob.settle(300));
/** Open a row of the plugin's settings by its name. */
const row = async (ob, name, inside = "") => { await ob.run(([n, b]) => { const r = [...document.querySelectorAll(".modal .setting-item")].filter((i) => new RegExp(n).test(i.textContent)).at(-1); r.scrollIntoView({ block: "center" }); (b ? r.querySelector(b) : r.querySelector("button") ?? r).click(); }, [name, inside]); await ob.settle(600); };
const option = async (ob, name) => { const i = await ob.run((n) => { const all = [...document.querySelectorAll("[role=option]")], at = all.findIndex((e) => e.textContent.trim().startsWith(n)); all[at]?.scrollIntoView({ block: "center" }); return at; }, name); await ob.settle(120); return i; };

export const GROUPS = {
	/** The whole window with a note that uses everything, and the same note at full length. */
	async launch(ob) {
		await ob.open(); await keep(ob, "launch");
		await ob.open({ size: [1120, 1500] }); await keep(ob, "launch-tall");
	},
	/** The ribbon button with its label. */
	async ribbon(ob) {
		await ob.open();
		const p = await ob.run(() => { const el = [...document.querySelectorAll(".side-dock-ribbon-action")].find((e) => /Quick insert/i.test(e.getAttribute("aria-label") ?? "")); el.classList.add("ob-hover"); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
		await ob.page.mouse.move(p[0], p[1], { steps: 4 }); await ob.wait(700); await ob.settle(100);
		await keep(ob, "ribbon");
		await ob.run(() => document.querySelectorAll(".side-dock-ribbon-action").forEach((e) => e.classList.remove("ob-hover")));
	},
	async quick(ob) { await ob.open(); await ob.cmd("callout-studio:open-quick-insert"); await ob.settle(300); await keep(ob, "quick"); },
	/** New callout: empty, named, choosing a colour, and with Travel's colour and icon. */
	async create(ob) {
		await ob.cast({ remove: ["travel"] });
		await ob.open({ size: TALL });
		await ob.cmd("callout-studio:create-callout"); await ob.settle(400);
		await keep(ob, "create-empty");
		await ob.type("Travel"); await ob.settle(300); await keep(ob, "create-name");
		await ob.click(".modal .cs-dropdown-field"); await ob.settle(200); await keep(ob, "create-colors");
		const teal = await option(ob, "Teal");
		const at = await ob.run((i) => { const r = document.querySelectorAll("[role=option]")[i].getBoundingClientRect(); return [r.x + 60, r.y + r.height / 2]; }, teal);
		await ob.page.mouse.move(at[0], at[1], { steps: 3 }); await ob.settle(150); await keep(ob, "create-teal-hover");
		await ob.page.mouse.click(at[0], at[1]); await ob.settle(300); await keep(ob, "create-teal");
		await ob.click(".modal .cs-icon-tile"); await ob.settle(600);
		await ob.click(".icon-picker-search-input"); await ob.type("plane"); await ob.settle(500); await keep(ob, "picker-plane");
		await ob.click('.icon-picker-cell[aria-label$="lucide-plane"]'); await ob.settle(200); await ob.click(`${LAST} .mod-cta`); await ob.settle(500);
		await keep(ob, "create-done");
	},
	/** Pick an icon: the rocket is chosen, then the list of sources opens with every library installed. */
	async picker(ob) {
		await ob.cast({ remove: ["win"] });
		await ob.open({ size: TALL });
		await ob.cmd("callout-studio:create-callout"); await ob.type("Launch"); await ob.settle(200);
		await ob.click(".modal .cs-icon-tile"); await ob.settle(900);
		const rocket = '.icon-picker-cell[aria-label$="lucide-rocket"]';
		for (let i = 0; i < 12 && !(await ob.run((s) => !!document.querySelector(s), rocket)); i++) { await ob.run(() => [...document.querySelectorAll(".modal button")].find((b) => /Load more/.test(b.textContent)).click()); await ob.settle(300); }
		await ob.run((s) => { document.querySelector(s).scrollIntoView({ block: "center" }); document.activeElement.blur(); }, rocket); await ob.settle(200);
		await keep(ob, "picker");
		await ob.click(rocket); await ob.settle(250); await keep(ob, "picker-chosen");
		await ob.click(".icon-picker-source-dropdown .dropdown"); await ob.settle(500); await keep(ob, "picker-sources");
		console.log(await ob.run(() => [...document.querySelectorAll("[role=option]")].map((o) => o.innerText.replace(/\n/g, " / "))));
		await ob.run(() => { const l = document.querySelector("[role=option]").closest("[role=listbox]"); l.scrollTop = l.scrollHeight; }); await ob.settle(150); await keep(ob, "picker-sources-end");
		await ob.poke("[role=option]", await option(ob, "Custom")); await ob.settle(700); await keep(ob, "picker-own");
	},
	/** Settings of the block callout, with the corner slider at 4, 14 and 24. */
	async corner(ob) {
		await ob.open({ size: TALL }); await ob.settings(); await row(ob, "^Block callout style"); await keep(ob, "corner-4");
		const slide = (v) => ob.run((v) => { const input = [...document.querySelectorAll(".modal .setting-item")].find((i) => /corner|radius/i.test(i.textContent)).querySelector("input[type=range]"); input.value = v; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); }, v).then(() => ob.settle(300));
		for (const px of [14, 24]) { await slide(px); await keep(ob, `corner-${px}`); }
		await slide(4);
	},
	/** The command palette, asked for "callout", and for the shortcut the user made. */
	async palette(ob) {
		await ob.open(); await ob.cmd("command-palette:open"); await ob.settle(200); await keep(ob, "palette-empty"); await ob.type("callout"); await ob.settle(300); await keep(ob, "palette");
		await ob.key("Meta+a"); await ob.type("wrap in proj"); await ob.settle(300); await keep(ob, "palette-wrap");
	},
	/** Right-click on a callout. */
	async context(ob) {
		await ob.open(); await ob.poke(".cm-callout .callout-title-inner", 1, "right"); await ob.settle(300); await keep(ob, "context");
	},
	/** The outline of a note whose headings are callouts, while the headings fold away one after another. */
	async outline(ob) {
		await ob.open({ left: false, right: true });
		await ob.cmd("outline:open"); await ob.settle(2200); await ob.rest("The page, the"); await keep(ob, "outline");
		for (const [i, name] of ["Costs", "Ideas to try", "What we decided", "Dates"].entries()) {
			await ob.run((n) => { const e = app.workspace.getLeavesOfType("markdown")[0].view.editor; const line = e.getValue().slice(0, e.getValue().indexOf(`] ${n}`)).split("\n").length - 1; e.setCursor({ line, ch: 0 }); app.workspace.setActiveLeaf(app.workspace.getLeavesOfType("markdown")[0], { focus: true }); app.commands.executeCommandById("editor:toggle-fold"); }, name);
			await ob.settle(250); await ob.rest("The page, the"); await keep(ob, `fold-${i + 1}`);
		}
		await ob.cmd("editor:unfold-all");
	},
	/** Find callouts, all of them, then only the project notes, then a click on three of the results. */
	async find(ob) {
		await ob.open({ right: true, leftWidth: 190, rightWidth: 330 });
		await ob.cmd("callout-studio:show-callout-occurrences"); await ob.settle(1800); await ob.rest("The page, the"); await keep(ob, "find-all");
		const panel = ".mod-right-split .workspace-leaf-content[data-type*=callout]";
		await ob.click(`${panel} .cs-dropdown-field`); await ob.settle(200); await keep(ob, "find-types");
		await ob.type("project"); await ob.settle(200); await ob.poke("[role=option]", 0); await ob.settle(900);
		await ob.page.mouse.move(560, 690); await ob.run(() => document.activeElement.blur()); await ob.settle(200); await keep(ob, "find-project");
		for (const i of [0, 1, 2]) {
			await ob.poke(`${panel} .cs-occurrences-result`, i); await ob.settle(420); await ob.page.mouse.move(560, 690);
			await keep(ob, `find-${i + 1}`);
			console.log(i, await ob.run(() => [...document.querySelectorAll("[class*=cs-callout-flash]")].map((e) => e.className)));
			await ob.wait(1300);
		}
	},
	/** Where the site is hosted, and what opens for Quartz. */
	async publish(ob) {
		await ob.open({ right: true, leftWidth: 190, rightWidth: 340 }); await ob.cmd("callout-studio:open-publish-to-web"); await ob.settle(1800); await ob.rest("The page, the"); await keep(ob, "publish");
		await ob.click('[data-cs-key="choose:quartz"]'); await ob.settle(1200); await ob.page.mouse.move(560, 690); await ob.rest("The page, the"); await keep(ob, "publish-quartz");
		console.log(await ob.run(() => document.querySelector(".mod-right-split .workspace-leaf.mod-active, .mod-right-split .cs-web-scroll").innerText.replace(/\n+/g, " / ").slice(0, 900)));
	},
	/** Obsidian's own thirteen, one under the other. */
	async stock(ob) {
		await ob.size(760, 1400); await ob.frame({ left: false, right: false, ribbon: false });
		const ids = ["note", "abstract", "info", "todo", "tip", "success", "question", "warning", "failure", "danger", "bug", "example", "quote"];
		await ob.note("Daily/Sunday.md", { text: `${ids.map((i) => `> [!${i}]\n> Lorem`).join("\n\n")}\n\nend\n`, at: -1 }); await ob.settle(300);
		await keep(ob, "stock");
	},
	/** One design in its three forms, in the order the voice names them. */
	async forms(ob) {
		await ob.open({ size: [900, 1000], left: false, ribbon: false, note: "Projects/Website refresh.md", rest: "", text: "The new home page goes live this spring.\n\n> [!project] Launch plan\n> Ship the first milestone this month.\n\nMaya writes, Noam draws, Dana tests.\n\n## [!project] Launch plan\n\nEverything for the first week is in one place.\n\nPrint the [!project]{Launch plan} before Friday.\n\nThen we eat cake.\n\n" });
		await keep(ob, "forms");
	},
	/** Bringing callouts over from other plugins: made-up settings files in the film's own vault. */
	async import(ob) {
		const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");
		const manager = { callouts: { custom: ["lecture", "exam", "homework", "lab"], settings: Object.fromEntries([["lecture", "graduation-cap", "#3949ab"], ["exam", "clipboard-check", "#e93147"], ["homework", "notebook-pen", "#ec7500"], ["lab", "flask-conical", "#00bfa5"]].map(([id, icon, c]) => [id, [{ changes: { icon: `lucide-${icon}`, color: rgb(c) } }]])) }, calloutDetection: { obsidian: true, theme: true, snippet: true } };
		const admonition = { userAdmonitions: Object.fromEntries([["story", "book", "#9c27b0"], ["quest", "map", "#08b94e"], ["treasure", "gem", "#e0ac00"]].map(([type, name, c]) => [type, { type, title: type[0].toUpperCase() + type.slice(1), icon: { type: "font-awesome", name }, color: rgb(c) }])) };
		await ob.run(async (files) => { for (const [folder, data] of files) { const dir = `${app.vault.configDir}/plugins/${folder}`; await app.vault.adapter.mkdir(dir); await app.vault.adapter.write(`${dir}/data.json`, JSON.stringify(data)); } }, [["callout-manager", manager], ["obsidian-admonition", admonition]]);
		const text = "> [!lecture] Week 3: tides\n> The moon does most of the work.\n\n> [!exam] Friday at nine\n> Chapters 1 to 4, one page of notes.\n\n> [!homework] Two graphs\n> Hand them in on Tuesday.\n\n> [!lab] Salt water\n> Bring the blue goggles.\n\n> [!story] The lighthouse\n> Nobody had lit it for years.\n\n> [!quest] Find the old map\n> Ask the baker first.\n\n> [!treasure] A small brass key\n> It opens something in chapter 9.\n\n";
		await ob.open({ size: [620, 1200], left: false, ribbon: false, note: "Daily/Sunday.md", text, rest: "" }); await keep(ob, "moved-before");
		for (const [from, file] of [["Callout Manager", "import-plugin"], ["Admonition", "import-plugin-2"]]) {
			await ob.open({ size: TALL, note: "Projects/Launch plan.md" }); await ob.settings(); await row(ob, "^Import callouts"); if (file === "import-plugin") await keep(ob, "import-source");
			await ob.run((n) => { const r = [...document.querySelectorAll(".modal-container:last-of-type .setting-item, .modal-container:last-of-type [class*=choice]")].find((i) => i.textContent.includes(n)); (r.querySelector("button") ?? r).click(); }, from); await ob.settle(700);
			await keep(ob, file);
			await ob.click(`${LAST} .mod-cta`); await ob.settle(900); await keep(ob, `${file}-done`);
			console.log(await ob.run(() => [...document.querySelectorAll(".notice")].map((n) => n.innerText)));
			await ob.tidy();
		}
		await ob.open({ size: [620, 1200], left: false, ribbon: false, note: "Daily/Sunday.md", rest: "" }); await keep(ob, "moved-after"); await look(ob.page, "moved", ["lecture", "exam", "homework", "lab", "story", "quest", "treasure"]);
		await ob.run(async () => { for (const folder of ["callout-manager", "obsidian-admonition"]) await app.vault.adapter.rmdir(`${app.vault.configDir}/plugins/${folder}`, true); });
	},
	/** Scan for callouts: the row, and the two types it finds. */
	async scan(ob) {
		await ob.note("Daily/Sunday.md", { text: "Rain all day, and a very good soup.\n\n> [!movie] The long one, again\n\n> [!quote-of-the-day] Slow is smooth\n" });
		await ob.open({ size: TALL }); await ob.settings(); await row(ob, "^My callout types"); await keep(ob, "types");
		await ob.run(() => { [...document.querySelectorAll(".modal .setting-item")].find((i) => /Scan for callouts/.test(i.textContent)).scrollIntoView({ block: "end" }); }); await ob.settle(200); await keep(ob, "types-scan");
		await ob.run(() => { const r = [...document.querySelectorAll(".modal .setting-item")].find((i) => /Scan for callouts/.test(i.textContent)); (r.querySelector("button, a") ?? r).click(); }); await ob.settle(900); await keep(ob, "scan-running");
		await ob.wait(2600); await ob.settle(300); await keep(ob, "scan-done");
	},
	/** Earlier versions of the setup, with times a person works at. */
	async versions(ob) {
		await ob.open({ size: TALL });
		await ob.run(async () => {
			const p = app.plugins.plugins["callout-studio"], data = structuredClone((await p.recovery.listVersions())[0].data);
			const at = (days, h, m) => { const t = new Date(); t.setDate(t.getDate() - days); t.setHours(h, m, 0, 0); return t.getTime(); };
			const less = structuredClone(data); less.callouts = less.callouts.filter((c) => !["win", "garden"].includes(c.id)); less.callouts.find((c) => c.id === "project").colorLight = "#d97706";
			const old = structuredClone(less); old.callouts = old.callouts.slice(0, 8);
			const older = structuredClone(old); older.callouts = older.callouts.slice(0, 5);
			const make = (d, time, kind, reason, i) => ({ key: `film-${i}`, time, reason: { kind, reason }, data: d, copies: [{ kind, time, path: kind === "backup" ? "backups/film.json" : null, historyHash: kind === "history" ? `film-${i}` : null, origin: "this-device", data: d }] });
			p.recovery.filmList = p.recovery.listVersions;
			p.recovery.listVersions = async () => [make(data, at(0, 10, 24), "history", "edit", 0), make(less, at(0, 9, 47), "backup", "before-import", 1), make(old, at(1, 17, 18), "backup", "before-reset", 2), make(older, at(1, 16, 52), "history", "edit", 3)];
		});
		await ob.settings(); await row(ob, "^Restore an earlier"); await ob.settle(300); await keep(ob, "versions");
		await ob.run(() => [...document.querySelectorAll(".modal button")].filter((b) => /^Restore$/.test(b.textContent.trim()) && !b.disabled && b.getAttribute("aria-disabled") !== "true")[1].click()); await ob.settle(500); await keep(ob, "versions-confirm");
		await ob.tidy();
		await ob.run(() => { const r = app.plugins.plugins["callout-studio"].recovery; delete r.listVersions; delete r.filmList; });
	},
	/** S03 and S04: the same four callouts in Obsidian alone, and with the plugin. */
	async four(ob) {
		const text = "> [!deadline] Send the deck by Friday\n\n> [!idea]\n\n> [!decision]\n\n> [!win]\n\n";
		await ob.plugin(false);
		await ob.open({ size: [900, 620], left: false, ribbon: false, note: "Meetings/Weekly sync.md", text, rest: "" }); await keep(ob, "four-stock");
		await ob.plugin(true); await ob.cast(null);
		await ob.open({ size: [900, 620], left: false, ribbon: false, note: "Meetings/Weekly sync.md", text, rest: "" }); await keep(ob, "four-painted");
	},
	/** S15: the same note after somebody went too far, and half way back. */
	async looks(ob) {
		const usual = await ob.run(() => app.plugins.plugins["callout-studio"].registry.getAll().filter((d) => !d.builtIn).map((d) => structuredClone(d)));
		const loud = (ids, color, dark, icon) => usual.filter((d) => ids.includes(d.id)).map((d) => ({ ...d, colorLight: color, colorDark: dark, paletteId: undefined, icon: { type: "lucide", value: `lucide-${icon}` } }));
		await ob.open({ size: [1120, 1500] });
		for (const [name, list] of [["look-now", loud(["project", "deadline", "decision", "idea", "budget", "win"], "#ec7500", "#e9973f", "megaphone")], ["look-morning", loud(["decision", "idea", "budget"], "#ec7500", "#e9973f", "megaphone")]]) {
			await ob.run((l) => { const { registry } = app.plugins.plugins["callout-studio"]; for (const d of l) registry.update(d.id, d); }, list); await ob.settle(500); await ob.rest("The page, the"); await keep(ob, name); await look(ob.page, name.slice(5), ["project", "deadline", "decision", "idea", "budget", "win"]);
			await ob.run((l) => { const { registry } = app.plugins.plugins["callout-studio"]; for (const d of l) registry.update(d.id, d); }, usual); await ob.settle(300);
		}
	},
	/** The palette editor: Sunset, from coral to lilac, and its Intensity slider at both ends. Then a note that wears it. */
	async sunset(ob) {
		await ob.open({ size: TALL });
		await ob.cmd("callout-studio:create-callout"); await ob.settle(400); await ob.type("Evening"); await ob.click(".modal .cs-dropdown-field"); await ob.settle(300);
		await ob.poke("[role=option]", await option(ob, "New palette")); await ob.settle(600);
		await ob.type("Sunset"); await ob.settle(150);
		await set(ob, `${LAST} input[type=color]`, "#ff7d63"); await set(ob, `${LAST} input[type=range]`, 22); await keep(ob, "sunset-solid");
		await ob.poke(`${LAST} .cs-select-dropdown`, 0); await ob.settle(300); await keep(ob, "sunset-style");
		await ob.poke(".menu .menu-item", 1); await ob.settle(400);
		await set(ob, `${LAST} input[type=color]`, "#bd72fa", 1);
		for (const v of [30, 26, 18, 14, 10, 22]) { await set(ob, `${LAST} input[type=range]`, v); await keep(ob, v === 22 ? "sunset" : `sunset-${v}`); }
		await ob.tidy();
		await ob.palettes([SUNSET]); await ob.cast({ add: [EVENING] });
		await ob.open({ size: [900, 560], left: false, ribbon: false, note: "Daily/Sunday.md", rest: "", text: "## [!evening] A walk at seven\n\n> [!evening] The bench by the lake\n> Bring a jacket, and the good camera.\n\nThen [!evening]{ice cream} on the way home.\n\n" }); await keep(ob, "evening");
	},
	/** The desk: every note the way it is typed, and with its callouts. Same sizes as the takes. */
	async desk(ob) {
		for (const [key, size] of [["weekly", [460, 420]], ["todo", [380, 700]], ["lisbon", [460, 420]], ["bread", [460, 420]], ["book", [460, 420]], ["monday", [1120, 700]]]) for (const [kind, text] of [["plain", plain(key)], ["special", special(key)]]) {
			const whole = key === "monday";
			await ob.open({ size, left: whole, ribbon: whole, note: DESK[key].file, text: `${text}\n\n`, rest: "" }); await keep(ob, `desk-${key}-${kind}`);
		}
	},
	/** Two in the morning: the phone, in the dark. */
	async phone(ob) {
		await ob.phone(async () => {
			await ob.size(393, 852, 3); await ob.theme("dark");
			for (const [kind, text] of [["plain", plain("ideas")], ["special", special("ideas")]]) { await ob.note(DESK.ideas.file, { text: `${text}\n\n` }); await ob.settle(300); await ob.rest(); await keep(ob, `phone-ideas-${kind}`); }
		});
	},
	/** Obsidian's own community plugins window. Every request it makes is answered here; nothing goes out. */
	async community(ob) {
		const plugin = process.env.PLUGIN_DIR, read = (f) => readFileSync(path.join(plugin, f), "utf8");
		const manifest = JSON.parse(read("manifest.json")), repo = "Callout-Studio/obsidian";
		const readme = read("README.md").replace(/<p align="center">\s*<a href="https:\/\/github\.com[\s\S]*?<\/p>/, "").replace(/<p align="center">\s*<img src="assets\/readme\/00-banner[\s\S]*?<\/p>/, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "");
		const files = { "community-plugins.json": JSON.stringify([{ id: manifest.id, name: manifest.name, author: manifest.author, description: manifest.description, repo }]), "community-plugin-stats.json": "{}", "community-plugin-deprecation.json": "{}", "manifest.json": JSON.stringify(manifest), "versions.json": read("versions.json"), "README.md": readme };
		await ob.open({ size: TALL });
		await ob.run((files) => {
			const { ipcRenderer } = electron;
			window.filmSend ??= ipcRenderer.send.bind(ipcRenderer);
			window.filmAsked = [];
			ipcRenderer.send = (channel, id, options, ...rest) => {
				if (channel !== "request-url") return window.filmSend(channel, id, options, ...rest);
				const name = Object.keys(files).find((f) => options.url.endsWith(f)); window.filmAsked.push(`${options.url} ${name ? "answered" : "refused"}`);
				setTimeout(() => ipcRenderer.emit(id, {}, name ? { status: 200, headers: { "content-type": "text/plain" }, body: new TextEncoder().encode(files[name]).buffer } : { status: 404, headers: {}, body: new ArrayBuffer(0) }), 5);
			};
		}, files);
		try {
			const mine = await ob.run(() => { const { manifests } = app.plugins, m = manifests["callout-studio"]; delete manifests["callout-studio"]; window.filmManifest = m; return !!m; });
			await ob.settings("community-plugins"); await keep(ob, "community-settings");
			await ob.run(() => [...document.querySelectorAll(".modal button")].find((b) => /^Browse$/.test(b.textContent.trim())).click()); await ob.settle(900); await keep(ob, "community-list");
			await ob.click(`${LAST} .community-modal-search input`); await ob.type("Callout Studio"); await ob.settle(600); await keep(ob, "community-typed");
			await ob.click(`${LAST} .community-item`); await ob.settle(900); await keep(ob, "community-page");
			await ob.run(() => { app.plugins.manifests["callout-studio"] = window.filmManifest; app.plugins.filmPlugin = app.plugins.plugins["callout-studio"]; app.plugins.filmGet = app.plugins.getPlugin; app.plugins.getPlugin = (id) => (id === "callout-studio" ? null : app.plugins.filmGet(id)); });
			await ob.run(() => document.querySelector(".modal-container:last-of-type .community-item").click()); await ob.settle(900); await keep(ob, "community-enable");
			await ob.run(() => { delete app.plugins.getPlugin; delete app.plugins.filmGet; delete app.plugins.filmPlugin; });
			await ob.run(() => document.querySelector(".modal-container:last-of-type .community-item").click()); await ob.settle(900); await keep(ob, "community-done");
			console.log(mine, await ob.run(() => window.filmAsked));
		} finally {
			await ob.run(() => { app.plugins.manifests["callout-studio"] ??= window.filmManifest; if (window.filmSend) electron.ipcRenderer.send = window.filmSend; delete window.filmSend; delete window.filmManifest; });
		}
	},
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const wanted = process.argv.slice(2);
	await drive(async (ob) => {
		for (const [name, group] of Object.entries(GROUPS)) {
			if (wanted.length && !wanted.includes(name)) continue;
			const started = Date.now();
			try { await group(ob); } catch (error) { console.error(`FAILED ${name}: ${error.message.split("\n").slice(0, 2).join(" ")}`); process.exitCode = 1; if (process.env.SHOTS) await ob.shot(path.join(process.env.SHOTS, `failed-${name}.png`)); }
			await ob.tidy(); await ob.palettes([]); await ob.cast(null); await ob.theme("light"); await restore(ob.page);
			console.log(`-- ${name} ${((Date.now() - started) / 1000).toFixed(1)}s`);
		}
	});
}
