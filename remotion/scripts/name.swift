/**
 * name.swift - the title of S04 as outlines: the marks `# [!studio] ` and the name, letter by letter.
 *
 *   swift scripts/name.swift public/fonts/InterVariable.woff2 > src/data/name.json      (macOS)
 *
 * Every letter twice: as a heading of the app is set (weight 700 at optical size 25.888), and as the logo is (750 at 32).
 * Both have the same points, so the film can go from one to the other. `at` is where each letter begins, and the end.
 */
import CoreText
import Foundation

let looks: [(weight: Double, optical: Double)] = [(700, 25.888), (750, 32)]
let file = try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))
let inter = (CTFontManagerCreateFontDescriptorsFromData(file as CFData) as! [CTFontDescriptor])[0]
func short(_ v: CGFloat) -> String { String(format: "%g", (Double(v) * 10).rounded() / 10) }

// The app shapes `[` and `!` apart, so the bracket does not rise to the height of the capitals.
let plain = [[kCTFontOpenTypeFeatureTag: "calt", kCTFontOpenTypeFeatureValue: 0]] as [[CFString: Any]]
let list = { (all: [String]) in "[" + all.joined(separator: ", ") + "]" }

func outlines(_ text: String) -> String {
	var glyphs: [String: [String]] = [:], at = Array(repeating: [String](), count: text.count + 1)
	for look in looks {
		let axes = [0x77676874: look.weight, 0x6F70737A: look.optical] as [NSNumber: NSNumber]
		let font = CTFontCreateWithFontDescriptor(CTFontDescriptorCreateCopyWithAttributes(inter, [kCTFontVariationAttribute: axes, kCTFontFeatureSettingsAttribute: plain] as CFDictionary), 2048, nil)
		let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font]))
		let run = (CTLineGetGlyphRuns(line) as! [CTRun])[0], all = CFRange(location: 0, length: 0)
		var ids = [CGGlyph](repeating: 0, count: text.count), places = [CGPoint](repeating: .zero, count: text.count)
		CTRunGetGlyphs(run, all, &ids); CTRunGetPositions(run, all, &places)
		for (i, letter) in text.enumerated() {
			at[i].append(short(places[i].x))
			if glyphs[String(letter)]?.count == at[i].count { continue }
			var d = ""
			CTFontCreatePathForGlyph(font, ids[i], nil)?.applyWithBlock { e in
				let el = e.pointee, count = [1, 1, 2, 3, 0][Int(el.type.rawValue)]
				d += ["M", "L", "Q", "C", "Z"][Int(el.type.rawValue)] + (0..<count).map { "\(short(el.points[$0].x)) \(short(-el.points[$0].y))" }.joined(separator: " ")
			}
			glyphs[String(letter), default: []].append(d)
		}
		at[text.count].append(short(CTLineGetTypographicBounds(line, nil, nil, nil)))
	}
	let rows = glyphs.sorted { $0.key < $1.key }.map { "\t\t\t\"\($0.key)\": " + list($0.value.map { "\"\($0)\"" }) }
	return "{\n\t\t\"text\": \"\(text)\",\n\t\t\"at\": \(list(at.map(list))),\n\t\t\"glyphs\": {\n\(rows.joined(separator: ",\n"))\n\t\t}\n\t}"
}
print("{\n\t\"marks\": \(outlines("# [!studio] ")),\n\t\"name\": \(outlines("Callout Studio"))\n}")
