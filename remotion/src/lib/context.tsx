import { createContext, useContext, type ReactNode } from "react";
import { light, type ObsidianTheme } from "../theme";

const ThemeContext = createContext<ObsidianTheme>(light);
export const useTheme = () => useContext(ThemeContext);
export const Theme = ({ value, children }: { value: ObsidianTheme; children: ReactNode }) => <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;

/** How much the camera magnifies what is inside it. Hairlines and carets use it to keep a sensible thickness. */
const ScaleContext = createContext(1);
export const useScale = () => useContext(ScaleContext);
export const Scale = ScaleContext.Provider;

/** A border that stays a hairline when the camera comes close: `px` is its thickness on screen. */
export const useHair = (px = 1.5) => {
	const s = useScale();
	return Math.min(1, px / s);
};
