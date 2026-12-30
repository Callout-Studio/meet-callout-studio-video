/** S13. A link to a heading of the same note keeps the heading's icon and colour. */
export const options = { size: [900, 1000], note: "Projects/Launch plan.md", text: null, watch: [".status-bar"] };
export default async (rec) => {
	await rec.click("Everything else waits."); await rec.type("\nTesting: see "); await rec.wait(150); rec.mark("start");
	await rec.type("[[#"); await rec.wait(400); rec.mark("headings");
	await rec.press("ArrowDown", 1); await rec.wait(120); rec.mark("dates");
	if (!(await rec.page.evaluate(() => document.querySelector(".suggestion-item.is-selected")?.textContent ?? "")).startsWith("Dates")) { await rec.press("ArrowDown"); await rec.wait(120); rec.mark("dates"); }
	await rec.press("Enter"); await rec.wait(300); rec.mark("picked");
	await rec.type(" "); await rec.wait(150); rec.mark("link");
};
