/** S04. The name of the plugin, written the way the plugin is used. */
import { STUDIO, definition } from "../vault.mjs";
export const options = { size: [900, 420], note: "Daily/Sunday.md", text: "\n\n", at: 0, cast: { add: [definition(STUDIO)] } };
export default async (rec) => {
	await rec.type("# [!studio] "); rec.mark("token");
	await rec.type("Callout Studio"); rec.mark("typed");
	await rec.press("Escape");
	await rec.click(-1); rec.mark("done");
};
