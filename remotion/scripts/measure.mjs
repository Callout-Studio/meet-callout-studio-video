/**
 * measure.mjs - where things are inside a scene or a take, in the app's pixels.
 *
 *   node scripts/measure.mjs picker-chosen ".icon-picker-item.is-selected" ".modal"
 *   node scripts/measure.mjs weekly:deck ".cm-line"         a take at a named moment (or a state number)
 *   LOOK=look-now SIZE=900x1000 node scripts/measure.mjs launch ".callout"
 */
import { getCompositions, openBrowser, renderStill } from "@remotion/renderer";
import { bundleOnly } from "./lib.mjs";

const [what, ...on] = process.argv.slice(2), [name, state] = what.split(":");
const inputProps = { name, state, on, look: process.env.LOOK ?? "", ...(process.env.SIZE ? { size: process.env.SIZE.split("x").map(Number) } : {}) };
const { serveUrl } = await bundleOnly(["Measure"]);
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
const [composition] = await getCompositions(serveUrl, { puppeteerInstance: browser, inputProps });
const seen = new Set();
await renderStill({ composition, serveUrl, output: null, inputProps, puppeteerInstance: browser, onBrowserLog: (l) => { if (l.text.startsWith("BOX ") && !seen.has(l.text)) { seen.add(l.text); console.log(l.text.slice(4)); } else if (l.type === "error") console.error(l.text.slice(0, 300)); } });
await browser.close({ silent: true });
process.exit(0);
