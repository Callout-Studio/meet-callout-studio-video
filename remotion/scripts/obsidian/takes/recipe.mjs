/** S06. A type that does not exist yet: the list offers to make it. */
export const options = { size: [900, 560], note: "Recipes/Sunday bread.md", text: "Mix at night, shape in the morning.\n\n", cast: { remove: ["recipe"] } };
export default async (rec) => {
	await rec.wait(100); rec.mark("empty");
	await rec.type("> [!"); await rec.wait(250); rec.mark("open");
	await rec.type("recipe"); await rec.wait(250); rec.mark("typed");
	const rows = await rec.page.evaluate(() => document.querySelectorAll(".suggestion-container .suggestion-item").length);
	for (let i = 1; i < rows; i++) await rec.press("ArrowDown");
	rec.mark("create");
};
