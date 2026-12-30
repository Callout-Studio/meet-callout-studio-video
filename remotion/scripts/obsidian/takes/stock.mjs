/** S03. A plain line becomes one of Obsidian's own callouts, then another, then another. */
export const options = { size: [900, 420], note: "Meetings/Weekly sync.md", text: "Send the deck by Friday\n\n", at: 0 };
export default async (rec) => {
	await rec.wait(100); rec.mark("line");
	await rec.type("> [!note] "); rec.mark("typed");
	await rec.press("Escape");
	await rec.click(-1); rec.mark("note");
	await rec.click("[!note"); rec.mark("back");
	await rec.press("Backspace", 4); await rec.type("info"); await rec.press("Escape"); rec.mark("info-raw");
	await rec.click(-1); rec.mark("info");
	await rec.click("[!info"); await rec.press("Backspace", 4); await rec.type("todo"); await rec.press("Escape"); rec.mark("todo-raw");
	await rec.click(-1); rec.mark("todo");
};
