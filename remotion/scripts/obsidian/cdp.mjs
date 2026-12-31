/** cdp.mjs - connect to the film's Obsidian (see launch.mjs) and get its main page. */
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { PORT, root, vault } from "./launch.mjs";

const { chromium } = createRequire(path.join(root, "package.json"))("playwright");

const real = (folder) => { try { return realpathSync(folder); } catch { return folder; } };

/**
 * Stop unless this page has the film's own vault open. Any Obsidian can answer on the port,
 * and the scripts change settings and delete notes for good (`restore` in vault.mjs).
 */
async function check(page) {
	// Right after launch the page is there before the app is.
	const handle = await page.waitForFunction(() => globalThis.app?.vault?.adapter?.getBasePath?.(), null, { polling: 250, timeout: 30000 });
	const open = await handle.jsonValue();
	if (real(open) !== real(vault)) throw new Error(`The Obsidian on port ${PORT} has another vault open: ${open}\nNothing was changed. Close it, then run launch.mjs --stop and launch.mjs`);
}

export async function connect() {
	const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
	try {
		const pages = browser.contexts().flatMap((c) => c.pages());
		const page = pages.find((p) => p.url().startsWith("app://obsidian.md"));
		if (!page) throw new Error("The film's Obsidian has no main window");
		await check(page);
		const session = await page.context().newCDPSession(page);
		return { browser, page, pages, session };
	} catch (error) {
		await browser.close();
		throw error;
	}
}
