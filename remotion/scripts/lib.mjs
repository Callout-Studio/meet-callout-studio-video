/** Shared by still.mjs, measure.mjs and render.mjs: bundling only what is asked for. */
import { bundle } from "@remotion/bundler";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

export const root = path.resolve(import.meta.dirname, "..");
const TOOLS = ["Check", "Measure", "Thumbnail", "ThumbnailMore", "ThumbnailIcon", "ThumbnailTop", "ThumbnailLeft"];
const FULL = { line: `import { Full } from "../Full";`, tag: `<Composition id="Full" component={Full} width={1920} height={1080} fps={60} durationInFrames={TOTAL_FRAMES} />` };

/**
 * A bundle with just these compositions, so a half-written shot next door cannot
 * break it. Returns the address and a function that cleans up.
 */
export async function bundleOnly(ids) {
	const dir = path.join(root, "src/.entries"), entry = path.join(dir, `e${process.pid}.tsx`);
	mkdirSync(dir, { recursive: true });
	const parts = ids.map((id) => id === "Full" ? FULL : TOOLS.includes(id)
		? { line: `import { ${id} } from "../${id.startsWith("Thumbnail") ? "thumbnails/" : ""}${id}";`, tag: `<Composition id="${id}" component={${id}} width={1920} height={1080} fps={60} durationInFrames={1} />` }
		: { line: `import { ${id}, stills as ${id}stills } from "../shots/${id}";\nconst At${id} = () => <ShotStart.Provider value={(SHOTS as never as Record<string, { from: number }>)["${id}"]?.from ?? 0}><${id} /></ShotStart.Provider>;`, tag: `<Composition id="${id}" component={At${id}} width={1920} height={1080} fps={60} durationInFrames={(SHOTS as never as Record<string, { durationInFrames: number }>)["${id}"]?.durationInFrames ?? 600} defaultProps={{ stills: ${id}stills } as never} />` });
	writeFileSync(entry, `import { Composition, registerRoot } from "remotion";\nimport { ShotStart } from "../film/Camera";\nimport { SHOTS, TOTAL_FRAMES } from "../timing";\n${parts.map((p) => p.line).join("\n")}\nvoid [SHOTS, TOTAL_FRAMES, ShotStart];\nregisterRoot(() => <>${parts.map((p) => p.tag).join("")}</>);\n`);
	const outDir = path.join(root, "node_modules/.cache/film", `b${process.pid}`);
	const clean = () => { rmSync(entry, { force: true }); rmSync(outDir, { recursive: true, force: true }); };
	process.on("exit", clean);
	const serveUrl = await bundle({ entryPoint: entry, publicDir: path.join(root, "public"), outDir, enableCaching: false });
	return { serveUrl, clean };
}
