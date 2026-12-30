import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { FONT, MONO } from "./theme";

const inter = staticFile("fonts/InterVariable.woff2");

/** Everything is measured, so nothing may render before these are in (see lib/Ready.tsx). */
export const fontsReady = Promise.all([
	loadFont({ family: FONT, url: inter, weight: "100 900" }),
	// The names Obsidian's own style sheets ask for. Same files as the ones inside the app.
	loadFont({ family: "Inter", url: inter, weight: "100 900" }),
	loadFont({ family: "Inter", url: staticFile("fonts/InterVariable-Italic.woff2"), weight: "100 900", style: "italic" }),
	loadFont({ family: MONO, url: staticFile("fonts/JetBrainsMono.woff2"), weight: "100 800" }),
]);
