/** S01. A new note: its name is typed, then the first lines. */
export const options = {
	size: [1120, 700], frame: { left: true, right: false, ribbon: true, leftWidth: 200 },
	note: "Daily/Untitled.md", rename: true, without: ["Daily/Monday.md"],
	watch: [".workspace-leaf.mod-active .inline-title", ".mod-root .workspace-tab-header.is-active .workspace-tab-header-inner-title", ".workspace-leaf.mod-active .view-header-title-container", ".nav-files-container", ".status-bar"],
};
export default async (rec) => {
	await rec.type("Monday"); rec.mark("name");
	await rec.press("Enter"); await rec.wait(400); rec.mark("body");
	await rec.type("Good morning."); rec.mark("morning");
	await rec.type(" Coffee first."); rec.mark("first");
	await rec.type("\n\n- Call the printer about the posters"); rec.mark("one");
	await rec.type("\nLunch with Dana at one"); rec.mark("two");
	await rec.type("\nRead ten pages"); rec.mark("three");
};
