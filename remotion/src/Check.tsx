import { getInputProps } from "remotion";
import { Ready } from "./lib/Ready";
import { Obsidian, type Scene } from "./obsidian/Obsidian";
import { Typing, type TakeData } from "./obsidian/Take";

const takes = import.meta.webpackContext("./obsidian/takes", { regExp: /\.json$/ });
const scenes = import.meta.webpackContext("./obsidian/scenes", { regExp: /\.json$/ });

/**
 * A contact sheet of recorded material, for checking it by eye:
 *   SHEET='{"cols":3,"items":["stock:typed","scene:picker"]}' node scripts/still.mjs out 1 Check
 */
export const Check: React.FC = () => {
	const { cols = 3, items = [] } = getInputProps() as { cols?: number; items?: string[] };
	const cell = 1920 / cols;
	return (
		<Ready>
			<div style={{ width: 1920, minHeight: 1080, background: "#c9c6d8", display: "flex", flexWrap: "wrap", alignItems: "flex-start" }}>
				{items.map((item) => {
					const [name, state, look = ""] = item.split(":"), isScene = name === "scene";
					const scene = isScene ? (scenes(`./${state}.json`) as Scene) : (takes(`./${name}.json`) as TakeData).scene;
					const k = Math.min((cell - 12) / scene.w, 1080 / Math.ceil(items.length / cols) / scene.h);
					return (
						<div key={item} style={{ width: cell - 12, height: scene.h * k, margin: 6, position: "relative", overflow: "hidden" }}>
							<div style={{ position: "absolute", transform: `scale(${k})`, transformOrigin: "0 0", width: scene.w, height: scene.h }}>
								{isScene ? <Obsidian scene={scene} className={look} /> : <Typing take={takes(`./${name}.json`) as TakeData} state={/^\d+$/.test(state) ? Number(state) : state} className={look} />}
							</div>
						</div>
					);
				})}
			</div>
		</Ready>
	);
};
