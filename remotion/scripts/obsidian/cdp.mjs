/** cdp.mjs - connect to the film's Obsidian (see launch.mjs) and get its main page. */
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { PORT, root, vault } from "./launch.mjs";

const { chromium } = createRequire(path.join(root, "package.json"))("playwright");

/** Every page of the app is under this address. The window that asks which vault to open is starter.html. */
const APP = "app://obsidian.md/", CHOOSER = `${APP}starter.html`;

const real = (folder) => { try { return realpathSync(folder); } catch { return folder; } };

const NO_VAULT = "has no vault open";
/** The error for an Obsidian that is not ours to touch. */
const refuse = (why) => new Error(`The Obsidian on port ${PORT} ${why}\nNothing was changed. Close it, then run launch.mjs --stop and launch.mjs`);

/**
 * Stop unless this page has the film's own vault open. Any Obsidian can answer on the port,
 * and the scripts change settings and delete notes for good (`restore` in vault.mjs).
 */
async function check(page) {
	// Right after launch the page is there before the app is.
	const handle = await page.waitForFunction(() => globalThis.app?.vault?.adapter?.getBasePath?.(), null, { polling: 250, timeout: 30000 })
		.catch((error) => { throw error.name === "TimeoutError" ? refuse(NO_VAULT) : error; });
	const open = await handle.jsonValue();
	if (real(open) !== real(vault)) throw refuse(`has another vault open: ${open}`);
}

export async function connect() {
	const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
	try {
		const pages = browser.contexts().flatMap((c) => c.pages());
		// The chooser can be open next to the vault, so it counts only when it is alone.
		const windows = pages.filter((p) => p.url().startsWith(APP)), page = windows.find((p) => !p.url().startsWith(CHOOSER));
		if (!page) throw windows.length ? refuse(NO_VAULT) : new Error("The film's Obsidian has no main window");
		await check(page);
		const session = await page.context().newCDPSession(page);
		return { browser, page, pages, session };
	} catch (error) {
		await browser.close();
		throw error;
	}
}
