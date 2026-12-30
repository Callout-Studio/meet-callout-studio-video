/** S03. Obsidian by itself: whatever name a callout is given, it comes out as the same blue note with the pencil. */
export const options = { size: [900, 620], note: "Meetings/Weekly sync.md", text: `Send the deck by Friday${"\n".repeat(9)}`, at: 0, plugin: false };
export default async (rec) => {
	await rec.wait(100); rec.mark("line");
	await rec.type("> [!deadline] "); rec.mark("deadline-raw");
	await rec.press("ArrowDown", 2); rec.mark("deadline");
	for (const name of ["idea", "decision", "win"]) {
		await rec.type(`> [!${name}`); rec.mark(`${name}-half`);
		await rec.type("]"); await rec.press("Escape"); rec.mark(`${name}-raw`);
		await rec.press("ArrowDown", 2); rec.mark(name);
	}
};
