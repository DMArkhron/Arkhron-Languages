import { escapeHTML, getSetting, setSetting } from "../constants.js";
import LanguageProvider from "../providers/templates/Base.js";
import { NAME_ORDER } from "../world/languages.js";

const t = (key) => escapeHTML(game.i18n.localize(`ARKHRON_LANG.Choose.${key}`));

/** Idioma da interface de quem configura, para servir de idioma padrão da campanha. */
export function getInterfaceLanguage() {
	const keys = { pt: "portuguese", en: "english", es: "spanish", fr: "french", de: "german", it: "italian", ru: "russian" };
	const code = NAME_ORDER.find((lang) => String(game.i18n.lang).startsWith(lang)) ?? "en";
	return LanguageProvider.getWorldLabel(keys[code]);
}

/** Na primeira vez em cada mundo, pergunta ao Mestre que conjunto de idiomas usar. */
export async function askLanguageSet() {
	if (!game.user.isGM || getSetting("languageSetAsked")) return;
	// Com dois Mestres conectados, só um recebe a pergunta.
	if (game.users.activeGM && game.users.activeGM !== game.user) return;
	const choice = await foundry.applications.api.DialogV2.wait({
		window: { title: "ARKHRON_LANG.Choose.title", icon: "fa-solid fa-language" },
		position: { width: 520 },
		content: `<p>${t("text")}</p><p><strong>${t("fantasy")}</strong>: ${t("fantasyHint")}</p><p><strong>${t("world")}</strong>: ${t("worldHint")}</p><p>${t("later")}</p>`,
		buttons: [
			{ action: "fantasy", label: game.i18n.localize("ARKHRON_LANG.Choose.fantasy"), icon: "fa-solid fa-dragon", default: true },
			{ action: "world", label: game.i18n.localize("ARKHRON_LANG.Choose.world"), icon: "fa-solid fa-earth-americas" }
		],
		rejectClose: false
	});
	await setSetting("languageSetAsked", true);
	if (choice !== "world" || getSetting("languageSet") === "world") return;
	if (!getSetting("defaultLanguage")) await setSetting("defaultLanguage", getInterfaceLanguage());
	await setSetting("languageSet", "world");
	const Config = foundry.applications.settings?.SettingsConfig ?? globalThis.SettingsConfig;
	await Config.reloadConfirm({ world: true });
}
