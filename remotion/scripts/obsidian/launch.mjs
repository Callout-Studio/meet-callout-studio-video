/**
 * launch.mjs - start a separate Obsidian for the film, next to the one you use.
 *
 *   node scripts/obsidian/launch.mjs          start it (or say it already runs)
 *   node scripts/obsidian/launch.mjs --stop   quit it
 *
 * It has its own profile and its own vault (obsidian/Notes), so your vaults and
 * your running Obsidian are never opened or changed. The plugin is a copy of the
 * built files. A debugging port lets the capture scripts read its real page.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const PORT = 9333;
export const vault = path.join(root, "obsidian/Notes");
const profile = path.join(root, "obsidian/profile");
const plugin = process.env.PLUGIN_DIR;

/** The main process of OUR Obsidian: the one started with our profile folder. */
const running = () => {
	const lines = execFileSync("ps", ["-axo", "pid=,command="], { encoding: "utf8", maxBuffer: 1 << 26 }).split("\n");
	return lines.filter((l) => l.includes("MacOS/Obsidian ") && l.includes(`--user-data-dir=${profile}`) && !l.includes("--type=")).map((l) => Number(l.trim().split(/\s+/)[0]));
};

const write = (file, value) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value, null, 2)); };

function prepare() {
	if (!plugin) throw new Error("Set PLUGIN_DIR to the folder of the plugin (see remotion/README.md)");
	// Our own profile: one vault, no self-update, the newest app package on this Mac.
	write(path.join(profile, "obsidian.json"), { vaults: { ca110c75fd100001: { path: vault, ts: 1766360000000, open: true } }, frame: "hidden", updateDisabled: true });
	const mine = path.join(homedir(), "Library/Application Support/obsidian");
	const newest = readdirSync(mine).filter((f) => /^obsidian-[\d.]+\.asar$/.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).at(-1);
	if (newest && !existsSync(path.join(profile, newest))) copyFileSync(path.join(mine, newest), path.join(profile, newest));

	const dot = path.join(vault, ".obsidian"), here = path.join(dot, "plugins/callout-studio");
	mkdirSync(here, { recursive: true });
	for (const f of ["main.js", "styles.css", "manifest.json"]) copyFileSync(path.join(plugin, f), path.join(here, f));
	// The icon libraries the plugin would download, from the plugin's own folder.
	cpSync(path.join(plugin, "packs"), path.join(here, "icon-packs"), { recursive: true });
	cpSync(path.join(plugin, "icon-fonts"), path.join(here, "icon-fonts"), { recursive: true });
	if (!existsSync(path.join(dot, "app.json"))) write(path.join(dot, "app.json"), { livePreview: true, showInlineTitle: true, readableLineLength: true, showLineNumber: false, promptDelete: false, spellcheck: false });
	write(path.join(dot, "appearance.json"), { theme: "moonstone", accentColor: "", nativeMenus: false, showRibbon: true });
	write(path.join(dot, "community-plugins.json"), ["callout-studio"]);
	if (!existsSync(path.join(vault, "Projects"))) write(path.join(vault, "Projects/Launch plan.md"), "First line.\n");
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function endpoint() {
	try { return await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch { return null; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	if (process.argv.includes("--stop")) {
		for (const pid of running()) { process.kill(pid); console.log(`stopped ${pid}`); }
	} else if (running().length) console.log(`already running: ${running()}`);
	else {
		prepare();
		execFileSync("open", ["-g", "-j", "-n", "-a", "/Applications/Obsidian.app", "--args", `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT}`, "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--force-color-profile=srgb"]);
		for (let i = 0; i < 60 && !(await endpoint()); i++) await wait(500);
		const v = await endpoint();
		console.log(v ? `Obsidian for the film is up (pid ${running()}): ${v["User-Agent"]}` : "no answer on the debugging port");
	}
}
