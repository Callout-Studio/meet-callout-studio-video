import { useEffect, useState, type ReactNode } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { fontsReady } from "../fonts";

let loaded = false;
const done = fontsReady.then(() => document.fonts.ready).then(() => { loaded = true; });

/** Holds its children back until the fonts are in: layouts here are measured. */
export const Ready: React.FC<{ children: ReactNode }> = ({ children }) => {
	const [ready, setReady] = useState(loaded);
	const [handle] = useState(() => delayRender("fonts"));
	useEffect(() => { done.then(() => { setReady(true); continueRender(handle); }).catch(cancelRender); }, [handle]);
	return ready ? <>{children}</> : null;
};
