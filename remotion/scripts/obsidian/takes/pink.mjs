/** S09. One word makes this one pink; its brothers stay as they are. */
const three = (title) => `> [!mark] ${title}\n\n`;
export const options = { size: [900, 560], note: "Reading/Book notes.md", text: `${three("Page 12, the part about sleep")}${three("Read this twice")}${three("The list on page 40")}` };
export default async (rec) => {
	await rec.wait(100); rec.mark("three");
	await rec.click("[!mark] Read".slice(0, 0) || "sleep\n\n> [!mark"); rec.mark("raw");
	await rec.type("|pink"); await rec.wait(120); rec.mark("typed");
	await rec.press("Escape");
	await rec.click(-1); await rec.wait(200); rec.mark("pink");
};
