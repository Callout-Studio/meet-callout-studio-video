/** S01 and S18. Two in the morning, on the phone: slow, with second thoughts. */
export const options = { phone: true, size: [393, 852], note: "Inbox/Ideas.md", theme: "dark" };
export default async (rec) => {
	await rec.type("What if the map was the wall"); rec.mark("wrong");
	await rec.press("Backspace", 4); rec.mark("gone");
	await rec.type("menu?"); rec.mark("one");
	await rec.type("\n\nPaint the balcony blue."); rec.mark("two");
	await rec.type("\n\nA podcast of first sentences."); rec.mark("end");
};
