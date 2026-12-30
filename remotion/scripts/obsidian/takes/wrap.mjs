/** S11. A line is selected, the user's own shortcut is pressed, and it stands in a Project note. */
export const options = { size: [900, 420], note: "Inbox/Ideas.md", text: "Keep the scope small and measurable.\n\n", at: 0 };
export default async (rec) => {
	await rec.wait(100); rec.mark("line");
	await rec.select("Keep the scope small and measurable."); rec.mark("selected");
	await rec.run(() => app.commands.executeCommandById(Object.keys(app.commands.commands).find((c) => /film-wrap/.test(c)))); rec.mark("wrapped");
	await rec.click(-1); await rec.wait(200); rec.mark("box");
	console.log(JSON.stringify(rec.text));
};
