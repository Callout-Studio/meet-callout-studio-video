/**
 * app.mjs - hands on the film's Obsidian: open notes, press keys, take states.
 *
 * Only one script may drive the app at a time; `drive` waits for its turn.
 */
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { connect } from "./cdp.mjs";
import { root } from "./launch.mjs";
import { install } from "./page.mjs";
import { WRAP, callouts, pictures } from "./vault.mjs";

const lock = path.join(root, "obsidian/.busy");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function turn() {
	for (let i = 0; i < 1200; i++) {
		try { mkdirSync(lock); return; } catch {
			try { if (Date.now() - statSync(lock).mtimeMs > 240_000) rmSync(lock, { recursive: true, force: true }); } catch { /* just released */ }
			await wait(250);
		}
	}
	throw new Error("the film's Obsidian stayed busy for five minutes");
}

/** Run `work(ob)` with the app to itself, and leave it tidy. */
export async function drive(work) {
	await turn();
	const link = await connect().catch((error) => { rmSync(lock, { recursive: true, force: true }); throw error; });
	const { browser, page, session } = link;
	const failed = [];
	page.on("pageerror", (e) => failed.push(e.message));
	try {
		await session.send("Emulation.setFocusEmulationEnabled", { enabled: true });
		await page.evaluate(install);
		// Whatever an earlier visit left behind: own pictures, the shortcut, no palettes of one's own.
		await page.evaluate(({ pictures, WRAP }) => { const p = app.plugins.plugins["callout-studio"]; if (!p) return; p.registry.setUserImages(pictures); const s = p.registry.settings; s.customPalettes = []; if (!s.customCommands.some((c) => c.id === WRAP.id)) { s.customCommands = [WRAP]; p.customCommands.syncAll(); } }, { pictures, WRAP });
		const ob = handle(page, session);
		await ob.tidy();
		const result = await work(ob);
		await ob.tidy();
		if (failed.length) console.warn("page errors:", [...new Set(failed)].slice(0, 3).join(" | ").slice(0, 400));
		return result;
	} finally {
		await browser.close();
		rmSync(lock, { recursive: true, force: true });
	}
}

function handle(page, session) {
	const ob = {
		page, session, wait,
		run: (fn, arg) => page.evaluate(fn, arg),
		/** Two painted frames, then a short rest for debounced work. */
		settle: async (ms = 60) => { await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await wait(ms); },
		/** The window's size in CSS pixels. */
		size: async (width, height, deviceScaleFactor = 2) => { await session.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false }); await ob.settle(120); },
		cmd: async (id) => { await page.evaluate((c) => app.commands.executeCommandById(c), id); await ob.settle(250); },
		key: async (k) => { await page.keyboard.press(k); await ob.settle(); },
		type: async (text) => { for (const ch of text) { await page.keyboard.type(ch); await ob.settle(20); } },
		click: async (selector, options = {}) => { await page.locator(selector).first().click({ timeout: 4000, ...options }); await ob.settle(200); },
		/** Click by coordinates of an element, also when Playwright thinks it is covered. */
		poke: async (selector, nth = 0, button = "left") => {
			const p = await page.evaluate(([s, n]) => { const r = [...document.querySelectorAll(s)].at(n)?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }, [selector, nth]);
			if (!p) throw new Error(`nothing matches ${selector}`);
			await page.mouse.click(p[0], p[1], { button }); await ob.settle(200);
			return p;
		},
		theme: async (mode) => { await page.evaluate((m) => app.changeTheme(m === "dark" ? "obsidian" : "moonstone"), mode); await ob.settle(150); },
		/** Change who is there: {add: [definitions], remove: [ids]}. `null` brings the usual cast back. */
		cast: async (change) => {
			await page.evaluate(({ change, usual }) => {
				const { registry } = app.plugins.plugins["callout-studio"];
				if (!change) {
					for (const d of registry.getAll()) if (!d.builtIn && !usual.some((u) => u.id === d.id)) registry.remove(d.id);
					for (const u of usual) if (registry.has(u.id)) registry.update(u.id, u); else registry.add(u);
				} else { for (const id of change.remove ?? []) registry.remove(id); for (const d of change.add ?? []) registry.add(d); }
			}, { change, usual: callouts });
			await ob.settle(300);
		},
		/** The palettes the user made. */
		palettes: async (list) => { await page.evaluate((l) => { app.plugins.plugins["callout-studio"].registry.settings.customPalettes = l; }, list); },
		/** Obsidian alone, or with the plugin. */
		plugin: async (on) => {
			await page.evaluate((v) => (v ? app.plugins.enablePlugin("callout-studio") : app.plugins.disablePlugin("callout-studio")), on);
			if (on) await page.waitForFunction(() => app.plugins.plugins["callout-studio"]?.registry, null, { timeout: 20000 });
			await ob.settle(500);
		},
		/** Obsidian's own phone layout. The page loads again on the way in and on the way out. */
		phone: async (work) => {
			const flip = async (on) => {
				await page.evaluate((v) => { app.emulateMobile(v); }, on).catch(() => {});
				await wait(1200);
				await page.waitForFunction(() => globalThis.app?.workspace?.layoutReady && app.plugins.plugins["callout-studio"]?.registry, null, { timeout: 30000 });
				await page.evaluate(install); await ob.settle(500);
			};
			await flip(true);
			try { await work(); } finally { await ob.theme("light"); await wait(700); await flip(false); await ob.theme("light"); await wait(300); }
		},
		/** A window with a note in it, the caret resting on a plain line and out of sight. */
		open: async ({ size = [1120, 700], note = "Projects/Launch plan.md", text, left = true, right = false, leftWidth = 200, rightWidth = 320, ribbon = true, rest = "The page, the" } = {}) => {
			await ob.theme("light"); await ob.size(...size); await ob.frame({ left, right, ribbon, leftWidth, rightWidth }); await ob.note(note, { text });
			await ob.rest(rest);
		},
		rest: async (at = "") => {
			await page.evaluate((w) => { const e = app.workspace.getLeavesOfType("markdown")[0]?.view?.editor; if (!e) return; const i = w ? e.getValue().indexOf(w) : -1; e.setCursor(e.offsetToPos(i < 0 ? e.getValue().length : i)); e.scrollTo(0, 0); document.activeElement.blur(); }, at);
			await ob.settle(250);
		},
		/** Which parts of the window are open. */
		frame: async ({ left = true, right = false, ribbon = true, leftWidth = 270, rightWidth = 320 } = {}) => {
			await page.evaluate(({ left, right, ribbon, leftWidth, rightWidth }) => {
				const w = app.workspace;
				app.vault.setConfig("showRibbon", ribbon);
				if (left) { w.leftSplit.expand(); w.leftSplit.setSize(leftWidth); } else w.leftSplit.collapse();
				if (right) { w.rightSplit.expand(); w.rightSplit.setSize(rightWidth); } else w.rightSplit.collapse();
			}, { left, right, ribbon, leftWidth, rightWidth });
			await ob.settle(450);
		},
		/** Open a note, optionally with new text. mode: live, source or read. */
		note: async (file, { text, mode = "live", at = null } = {}) => {
			await page.evaluate(async ({ file, text, mode, at }) => {
				const folder = file.split("/").slice(0, -1).join("/");
				if (folder && !app.vault.getAbstractFileByPath(folder)) await app.vault.createFolder(folder);
				let f = app.vault.getAbstractFileByPath(file);
				if (!f) f = await app.vault.create(file, text ?? "");
				else if (text != null) await app.vault.modify(f, text);
				const leaf = app.workspace.getLeaf(false);
				await leaf.openFile(f, { active: true, state: { mode: mode === "read" ? "preview" : "source", source: mode === "source" } });
				app.workspace.setActiveLeaf(leaf, { focus: true });
				if (at != null && mode !== "read") { const e = leaf.view.editor; e.setCursor(e.offsetToPos(at < 0 ? e.getValue().length + 1 + at : at)); e.focus(); }
			}, { file, text, mode, at });
			await ob.settle(350);
		},
		/** The settings page of the plugin, inside the main window. */
		settings: async (tab = "callout-studio") => { await page.evaluate((t) => { app.setting.open(); app.setting.openTabById(t); }, tab); await ob.settle(500); },
		/** Close everything that floats. */
		tidy: async () => {
			await page.mouse.move(3, 3);
			await page.evaluate(() => { app.setting?.close?.(); document.querySelectorAll(".notice").forEach((n) => n.remove()); });
			for (let i = 0; i < 6; i++) {
				const open = await page.evaluate(() => document.querySelectorAll(".modal-container, .menu, .prompt, .suggestion-container, .popover").length);
				if (!open) break;
				await page.keyboard.press("Escape"); await wait(120);
			}
			await ob.settle(80);
		},
		snap: (selector) => page.evaluate((s) => film.snap(s), selector ?? "body"),
		save: async (name, selector) => {
			const scene = await page.evaluate((s) => film.snap(s), selector ?? "body"), file = path.join(root, "src/obsidian/scenes", `${name}.json`);
			writeFileSync(file, JSON.stringify(scene));
			console.log(`${name.padEnd(22)} ${scene.w}×${scene.h}  ${Math.round(scene.html.length / 1024)} KB`);
			return scene;
		},
		/** A real screenshot, to check a scene against. */
		shot: async (file) => { const { data } = await session.send("Page.captureScreenshot", { format: "png" }); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, Buffer.from(data, "base64")); },
	};
	return ob;
}
