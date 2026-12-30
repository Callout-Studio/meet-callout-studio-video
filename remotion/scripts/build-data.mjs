/**
 * Builds the icon tables the film draws from.
 *
 *   node scripts/build-data.mjs
 *
 * src/data/lucide.json     every Lucide icon Obsidian 1.15.1 ships (name -> inner SVG, 24px canvas)
 * src/data/libraries.json  shot 8: the same idea drawn by each library, cell by cell
 *
 * Sources: the Lucide table read out of Obsidian, the plugin's own packs/*.json,
 * Google's Material Symbols (Apache 2.0) and Noto Emoji (Apache 2.0).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const { PLUGIN_DIR, CACHE } = process.env;
if (!PLUGIN_DIR) throw new Error("Set PLUGIN_DIR to the folder of the plugin (see remotion/README.md)");
if (!CACHE) throw new Error("CACHE must hold probe/icons.json, mat300/ and noto/");
const json = (path) => JSON.parse(readFileSync(path, "utf8"));

// ── Lucide ────────────────────────────────────────────────────────────────
const TAGS = ["line", "circle", "polyline", "polygon", "ellipse", "rect", "path"];
const ATTRS = [["x1", "y1", "x2", "y2"], ["cx", "cy", "r", "fill"], ["points"], ["points"], ["cx", "cy", "rx", "ry"], ["x", "y", "width", "height", "rx", "ry"], ["d", "fill"]];
const lucide = {};
for (const [name, shapes] of Object.entries(json(join(CACHE, "probe/icons.json")))) {
	lucide[name] = shapes.map(([kind, ...values]) => `<${TAGS[kind]} ${ATTRS[kind].map((a, i) => (values[i] === undefined ? "" : `${a}="${values[i]}"`)).filter(Boolean).join(" ")}/>`).join("");
}
writeFileSync(join(root, "src/data/lucide.json"), JSON.stringify(lucide));

// ── Shot 8 ────────────────────────────────────────────────────────────────
// One idea per cell, so a cell keeps its meaning while the library redraws it:
// lucide | tabler | material | font awesome | emoji
const IDEAS = `
rocket|rocket|rocket_launch|rocket|🚀
heart|heart|favorite|heart|❤
star|star|star|star|⭐
sun|sun|sunny|sun|☀
moon|moon|bedtime|moon|🌙
cloud|cloud|cloud|cloud|☁
zap|bolt|bolt|bolt|⚡
flame|flame|local_fire_department|fire|🔥
leaf|leaf|eco|leaf|🍃
tree-pine|christmas-tree|park|tree|🌲
flower-2|flower|local_florist|seedling|🌸
mountain|mountain|landscape|mountain|🏔
waves|ripple|waves|water|🌊
book-open|book|menu_book|book-open|📖
bookmark|bookmark|bookmark|bookmark|🔖
pencil|pencil|edit|pencil|✏
feather|feather|ink_pen|feather|🪶
paintbrush|brush|brush|paintbrush|🖌
palette|palette|palette|palette|🎨
camera|camera|photo_camera|camera|📷
image|photo|image|image|🖼
music|music|music_note|music|🎵
headphones|headphones|headphones|headphones|🎧
mic|microphone|mic|microphone|🎤
video|video|videocam|video|🎥
clapperboard|movie|movie|clapperboard|🎬
coffee|coffee|local_cafe|mug-hot|☕
pizza|pizza|local_pizza|pizza-slice|🍕
apple|apple|nutrition|apple-whole|🍎
cherry|cherry|grocery|lemon|🍒
cake|cake|cake|cake-candles|🎂
utensils|tools-kitchen-2|restaurant|utensils|🍴
beer|beer|sports_bar|beer-mug-empty|🍺
gift|gift|redeem|gift|🎁
party-popper|confetti|celebration|champagne-glasses|🎉
trophy|trophy|trophy|trophy|🏆
medal|medal|military_tech|medal|🏅
crown|crown|chess_queen|crown|👑
gem|diamond|diamond|gem|💎
key|key|key|key|🔑
lock|lock|lock|lock|🔒
shield|shield|shield|shield-halved|🛡
swords|swords|swords|dragon|⚔
anchor|anchor|anchor|anchor|⚓
compass|compass|explore|compass|🧭
map|map|map|map|🗺
map-pin|map-pin|location_on|location-dot|📍
globe|world|public|globe|🌍
plane|plane|flight|plane|✈
car|car|directions_car|car|🚗
bike|bike|pedal_bike|bicycle|🚲
bus|bus|directions_bus|bus|🚌
sailboat|sailboat|sailing|sailboat|⛵
house|home|home|house|🏠
building|building|apartment|building|🏢
graduation-cap|school|school|graduation-cap|🎓
briefcase|briefcase|work|briefcase|💼
calendar|calendar|calendar_month|calendar|📅
clock|clock|schedule|clock|🕒
alarm-clock|alarm|alarm|bell|⏰
hourglass|hourglass|hourglass_empty|hourglass-half|⏳
mail|mail|mail|envelope|✉
message-circle|message-circle|chat_bubble|comment|💬
phone|phone|call|phone|📞
laptop|device-laptop|laptop_mac|laptop|💻
smartphone|device-mobile|mobile_2|mobile-screen|📱
cpu|cpu|memory|microchip|🤖
database|database|database|database|🗄
code|code|code|code|🧮
bug|bug|bug_report|bug|🐛
wrench|tool|build|wrench|🔧
hammer|hammer|hardware|hammer|🔨
scissors|scissors|content_cut|scissors|✂
paperclip|paperclip|attach_file|paperclip|📎
pin|pin|keep|thumbtack|📌
flag|flag|flag|flag|🚩
target|target|target|bullseye|🎯
lightbulb|bulb|lightbulb|lightbulb|💡
umbrella|umbrella|umbrella|umbrella|☂
snowflake|snowflake|ac_unit|snowflake|❄
thermometer|temperature|device_thermostat|temperature-half|🌡
stethoscope|stethoscope|stethoscope|stethoscope|🩺
pill|pill|pill|pills|💊
dna|dna-2|genetics|dna|🧬
atom|atom|experiment|atom|⚛
microscope|microscope|biotech|microscope|🔬
telescope|telescope|planet|satellite|🔭
flask-conical|flask|science|flask|🧪
brain|brain|neurology|brain|🧠
bone|bone|orthopedics|bone|🦴
cat|cat|pets|cat|🐱
dog|dog|sound_detection_dog_barking|dog|🐶
bird|feather|raven|crow|🐦
fish|fish|set_meal|fish|🐟
rabbit|paw|cruelty_free|hippo|🐰
turtle|bug|nest_eco_leaf|frog|🐢
dumbbell|barbell|fitness_center|dumbbell|🏋
gamepad-2|device-gamepad-2|sports_esports|gamepad|🎮
puzzle|puzzle|extension|puzzle-piece|🧩
dice-5|dice-5|casino|dice-five|🎲
ghost|ghost|skull|ghost|👻
smile|mood-smile|mood|face-smile|😀
users|users|group|users|👥
eye|eye|visibility|eye|👁
glasses|eyeglass|eyeglasses|glasses|👓
sprout|plant|potted_plant|plant-wilt|🌱
shell|spiral|cyclone|hurricane|🐚
guitar|guitar-pick|piano|guitar|🎸
tent|tent|camping|tent|⛺
ferris-wheel|carousel-horizontal|attractions|gauge|🎡
bot|robot|smart_toy|robot|🦾
sparkles|sparkles|star_shine|wand-magic-sparkles|✨
quote|quote|format_quote|quote-left|💭
`.trim().split("\n").map((line) => line.split("|"));

const OCTICONS = "rocket heart star sun moon cloud zap flame beaker telescope north-star globe book bookmark pencil paintbrush typography image device-camera video play broadcast megaphone bell clock stopwatch hourglass calendar history mail comment comment-discussion inbox paper-airplane link pin paperclip flag milestone goal trophy gift sparkle light-bulb key lock unlock shield shield-check law checklist tasklist check-circle x-circle alert question info light-bulb smiley person people organization home briefcase mortar-board package container archive database server cpu device-desktop device-mobile terminal code code-square codespaces git-branch git-merge git-commit git-pull-request git-compare repo repo-forked bug tools gear plug pulse graph meter table columns rows sidebar-expand search filter eye telescope-fill squirrel ruby infinity diamond dice hash heading bold italic quote list-unordered list-ordered tag share".split(" ");
const RPG = "crossed-swords dragon castle-emblem crown shield potion axe crystal-ball skull wolf-howl fairy scroll-unfurled key anvil torch compass gem-pendant helmet fire-symbol snowflake lightning-bolt moon-sun crystals quill-ink hourglass two-dragons relic-blade broadsword daggers crossbow archer target-arrows arrow-cluster fireball-sword frostfire flaming-trident bat-sword spinning-sword bubbling-potion round-bottom-flask corked-tube vial super-mushroom clover flower sprout-emblem pine-tree palm-tree zigzag-leaf acorn apple carrot cheese meat chicken-leg beer coffee-mug campfire candle lit-candelabra lantern-flame horn-call ocarina bell dice-six perspective-dice-six spades-card hearts-card chessboard rabbit raven fox cat lion horseshoe octopus sea-serpent spider-face venomous-snake scorpio bird-mask butterfly beetle feather-wing fairy-wand angel-wings queen-crown knight-helmet arcane-mask rune-stone sapphire diamond emerald gold-bar trophy guarded-tower locked-fortress mountains lighthouse telescope anchor bear-trap boomerang shuriken hammer shovel gears jigsaw-piece muscle-up player-king podium".split(" ");

// Logos everybody knows, clear in one colour. The first is for the tile, and the next 48 are the ones on view in the wall.
const SIMPLE = "obsidian github spotify figma youtube apple android discord firefoxbrowser googlechrome docker python react blender dropbox twitch steam playstation reddit pinterest instagram whatsapp telegram gitlab git linux ubuntu notion nodedotjs html5 swift rust googledrive gmail airbnb tiktok snapchat messenger wordpress soundcloud applemusic vlcmediaplayer dribbble unity wikipedia sketch evernote bluetooth googlemaps raspberrypi duolingo gimp inkscape krita audacity obsstudio sketchup cinema4d penpot framer behance unsplash godotengine unrealengine roblox itchdotio safari opera brave vivaldi duckduckgo thunderbird svelte angular tailwindcss typescript css npm vite nextdotjs kubernetes postgresql mongodb redis firebase supabase cloudflare jupyter tensorflow pytorch kotlin php ruby neovim electron flutter cplusplus markdown stackoverflow shazam deezer tidal applepodcasts strava openstreetmap waze trello asana todoist signal mastodon tripadvisor gnome".split(" ");

const pack = (name) => json(join(PLUGIN_DIR, "packs", `${name}.json`)).icons;
const packs = { tabler: pack("tabler-outline"), fa: pack("fa-solid"), octicons: pack("octicons"), rpg: pack("rpg-awesome"), simple: pack("simple-icons") };
const noto = json(join(CACHE, "noto/x/package/icons.json")), chars = json(join(CACHE, "noto/x/package/chars.json"));
const missing = [];
const largest = (sizes, want) => { const k = Object.keys(sizes); return sizes[want] ? want : k[k.length - 1]; };
const fromPack = (table, name, want) => {
	const sizes = table[name];
	if (!sizes) return void missing.push(name);
	const size = largest(sizes, want), { w, p } = sizes[size];
	return { n: name, w, h: Number(size), b: p.map(({ d, ...rest }) => `<path d="${d}"${Object.entries(rest).map(([k, v]) => ` ${k}="${v}"`).join("")}/>`).join("") };
};
const material = (name) => {
	try {
		const svg = readFileSync(join(CACHE, "mat300/x/package/rounded", `${name}.svg`), "utf8");
		return { n: name, w: 960, h: 960, b: /<path d="([^"]+)"/.exec(svg)[0].replace(/"$/, '"') + ' transform="translate(0 960)"/>' };
	} catch { return void missing.push(`material:${name}`); }
};
const emoji = (char) => {
	const code = [...char].map((c) => c.codePointAt(0).toString(16)).filter((c) => c !== "fe0f").join("-");
	const name = chars[code] ?? chars[`${code}-fe0f`], icon = name && noto.icons[name];
	if (!icon) return void missing.push(`emoji:${char} ${code}`);
	return { n: name, w: icon.width ?? noto.width ?? 128, h: icon.height ?? noto.height ?? 128, b: icon.body };
};
const line = (name) => (lucide[name] ? { n: name, w: 24, h: 24, b: lucide[name] } : void missing.push(`lucide:${name}`));

const libraries = {
	lucide: { name: "Lucide", icon: "feather", paint: "stroke", credit: "ISC, MIT", url: "lucide.dev", icons: IDEAS.map((i) => line(i[0])) },
	tabler: { name: "Tabler Icons", icon: "square-terminal", paint: "stroke", credit: "MIT", url: "tabler.io/icons", icons: IDEAS.map((i) => fromPack(packs.tabler, i[1], "24")) },
	material: { name: "Material Symbols", icon: "shapes", paint: "fill", credit: "Apache-2.0", url: "fonts.google.com/icons", icons: IDEAS.map((i) => material(i[2])) },
	octicons: { name: "Octicons", icon: "git-branch", paint: "fill", credit: "MIT", url: "primer.style/octicons", icons: [...new Set(OCTICONS)].map((n) => fromPack(packs.octicons, n, "24")) },
	fa: { name: "Font Awesome Free", icon: "flag", paint: "fill", credit: "CC-BY-4.0, MIT, OFL-1.1", url: "fontawesome.com", icons: IDEAS.map((i) => fromPack(packs.fa, i[3], "512")) },
	rpg: { name: "RPG Awesome", icon: "swords", paint: "fill", credit: "BSD-2-Clause", url: "nagoshiashumari.github.io/Rpg-Awesome/", icons: [...new Set(RPG)].map((n) => fromPack(packs.rpg, n, "1024")) },
	simple: { name: "Simple Icons", icon: "circle", paint: "fill", credit: "CC0-1.0", url: "simpleicons.org", icons: SIMPLE.map((n) => fromPack(packs.simple, n, "24")) },
	emoji: { name: "Emoji", icon: "smile", paint: "color", credit: "Apache-2.0", url: "github.com/googlefonts/noto-emoji", icons: IDEAS.map((i) => emoji(i[4])) },
};
for (const lib of Object.values(libraries)) lib.icons = lib.icons.filter(Boolean);
writeFileSync(join(root, "src/data/libraries.json"), JSON.stringify(libraries));
console.log("lucide", Object.keys(lucide).length, Object.entries(libraries).map(([k, v]) => `${k} ${v.icons.length}`).join(" · "));
if (missing.length) console.log("missing:", missing.join(" "));
