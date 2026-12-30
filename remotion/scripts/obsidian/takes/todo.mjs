/** S01 and S18. A list that does not stop. */
export const options = { size: [380, 700], note: "To do.md", watch: [".status-bar"] };
export default async (rec) => {
	await rec.type("- [ ] Water the plants\nPay the phone bill"); rec.mark("two");
	await rec.type("\nBook the dentist\nReturn the library books"); rec.mark("four");
	await rec.type("\nFix the bike\nBuy a birthday card"); rec.mark("six");
	await rec.type("\nCall the bank\nPrint the tickets\nNew light for the hall\nThank Maya"); rec.mark("ten");
	await rec.type("\nReturn the drill\nSell the old desk\nAsk Noam about May\nFind the blue bag\nBack up the photos\nOil the door"); rec.mark("end");
};
