/** cdp.mjs - connect to the film's Obsidian (see launch.mjs) and get its main page. */
import { createRequire } from "node:module";
import path from "node:path";
import { PORT, root } from "./launch.mjs";

const { chromium } = createRequire(path.join(root, "package.json"))("playwright");

export async function connect() {
	const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
	const pages = browser.contexts().flatMap((c) => c.pages());
	const page = pages.find((p) => p.url().startsWith("app://obsidian.md"));
	if (!page) throw new Error("The film's Obsidian has no main window");
	const session = await page.context().newCDPSession(page);
	return { browser, page, pages, session };
}
