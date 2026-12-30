/**
 * film-scenes.mjs - scenes drawn only for the film, by the same production
 * code the guide's scenes use. `film:guide/…` is the plugin's
 * scripts/user-guide folder and `film:src/…` is its source.
 *
 * film-sources        Pick an icon with its source menu open and every library installed
 * film-picker-<id>    the same window showing one library, with its real icons
 */
import { IconPicker } from "film:src/settings/iconpicker/IconPickerModal.ts";
import { setPackData } from "film:src/icons/packData.ts";
import { openModal, waitFor } from "film:guide/fixture-host.mjs";
import tablerOutline from "film:root/packs/tabler-outline.json";
import tablerFilled from "film:root/packs/tabler-filled.json";
import octicons from "film:root/packs/octicons.json";
import faSolid from "film:root/packs/fa-solid.json";
import faRegular from "film:root/packs/fa-regular.json";
import rpgAwesome from "film:root/packs/rpg-awesome.json";

const PACKS = { "tabler-outline": tablerOutline, "tabler-filled": tablerFilled, octicons, "fa-solid": faSolid, "fa-regular": faRegular, "rpg-awesome": rpgAwesome };

/** Every library on this device, as after a click on each Download button. */
function install(plugin) {
	for (const [id, file] of Object.entries(PACKS)) setPackData(id, file);
	plugin.icons.packs.state = () => "ready";
	plugin.icons.packs.isOnDevice = () => true;
}

async function open(plugin, icon, title) {
	install(plugin);
	const modal = new IconPicker(plugin, icon, { id: "project-note", name: "Project note" });
	const scene = openModal(modal, { title, description: title });
	await waitFor(() => modal.modalEl.querySelector(".icon-picker-grid .icon-picker-cell"), "the icon grid");
	return { modal, scene };
}

async function sources(plugin) {
	const { modal, scene } = await open(plugin, { type: "lucide", value: "rocket" }, "Every library installed");
	const field = modal.modalEl.querySelector(".icon-picker-source-row .cs-dropdown-field");
	field.click();
	await waitFor(() => field.getAttribute("aria-expanded") === "true", "the open source list");
	return scene;
}

const picker = (type, value) => async (plugin) => (await open(plugin, { type, value }, `Pick an icon: ${type}`)).scene;

export const scenes = {
	"film-sources": sources,
	"film-picker-lucide": picker("lucide", "rocket"),
	"film-picker-tabler": picker("tabler-outline", "rocket"),
	"film-picker-octicons": picker("octicons", "rocket"),
	"film-picker-fa": picker("fa-solid", "rocket"),
	"film-picker-rpg": picker("rpg-awesome", "dragon"),
};
