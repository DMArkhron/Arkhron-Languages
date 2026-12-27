import { MODULE_ID } from "./constants.js";
import { ArkhronLanguagesConfig } from "./forms/LanguagesConfig.js";

/** Registra uma configuração de mundo com nome e dica vindos do arquivo de tradução. */
export function addSetting(key, data) {
	game.settings.register(MODULE_ID, key, {
		name: `ARKHRON_LANG.Settings.${key}.name`,
		hint: `ARKHRON_LANG.Settings.${key}.hint`,
		scope: "world",
		config: false,
		...data
	});
}

const core = () => game.arkhronLanguages;
const reload = () => core()?.reload();
const redraw = () => core()?.refresh({ force: true });

/** Configurações mostradas em cada aba da janela, na ordem. */
export const TABS = {
	languages: [],
	actors: [],
	alphabets: ["RuneRegex", "exportFonts"],
	rules: ["defaultLanguage", "everyoneDefault", "minimumSkill", "languageStat", "replaceLanguages", "specialLanguage", "comprehendLanguages", "truespeech", "omniglot"],
	chat: ["enableChatFeatures", "displayTranslated", "hideTranslation", "runifyGM", "oocMode"],
	journal: ["IgnoreJournalFontSize", "JournalHighlightColor", "JournalHighlight"]
};

export function registerSettings() {
	game.settings.registerMenu(MODULE_ID, "config", {
		name: "ARKHRON_LANG.Config.menuName",
		label: "ARKHRON_LANG.Config.menuLabel",
		hint: "ARKHRON_LANG.Config.menuHint",
		icon: "fa-solid fa-language",
		type: ArkhronLanguagesConfig,
		restricted: true
	});

	// Dados editados nas tabelas da janela.
	addSetting("Languages", { type: Object, default: {}, onChange: reload });
	addSetting("WorldLanguages", { type: Object, default: {}, onChange: reload });
	addSetting("Fonts", { type: Object, default: {}, onChange: reload });
	addSetting("customLanguageList", { type: Object, default: {}, requiresReload: true, onChange: reload });

	// Idiomas
	addSetting("languageSet", { type: String, default: "fantasy", requiresReload: true, onChange: reload });
	addSetting("languageSetAsked", { type: Boolean, default: false });
	addSetting("everyoneDefault", { type: Boolean, default: true, onChange: redraw });
	addSetting("defaultLanguage", { type: String, default: "", onChange: reload });
	addSetting("replaceLanguages", { type: Boolean, default: false, requiresReload: true, onChange: reload });
	addSetting("omniglot", { type: String, default: "", requiresReload: true, onChange: reload });
	addSetting("comprehendLanguages", { type: String, default: "", requiresReload: true, onChange: reload });
	addSetting("truespeech", { type: String, default: "", requiresReload: true, onChange: reload });

	// Alfabetos
	addSetting("RuneRegex", { type: Boolean, default: false, onChange: redraw });
	addSetting("exportFonts", { type: Boolean, default: false, requiresReload: true });

	// Chat
	addSetting("enableChatFeatures", { type: Boolean, default: true, requiresReload: true });
	addSetting("displayTranslated", { type: Boolean, default: true, onChange: redraw });
	addSetting("hideTranslation", { type: Boolean, default: false, onChange: redraw });
	addSetting("runifyGM", { type: Boolean, default: false, onChange: redraw });
	addSetting("oocMode", {
		type: String,
		default: "gm",
		choices: {
			all: "ARKHRON_LANG.Settings.oocMode.all",
			gm: "ARKHRON_LANG.Settings.oocMode.gm",
			players: "ARKHRON_LANG.Settings.oocMode.players",
			none: "ARKHRON_LANG.Settings.oocMode.none"
		}
	});

	// Diários
	addSetting("IgnoreJournalFontSize", { type: Boolean, default: false, onChange: redraw });
	addSetting("JournalHighlightColor", { type: String, default: "#ffb400", isColor: true, onChange: applyHighlight });
	addSetting("JournalHighlight", { type: Number, default: 25, range: { min: 0, max: 100, step: 5 }, onChange: applyHighlight });

	// Preferências de cada jogador
	addSetting("userDefaultLanguage", { scope: "user", config: true, type: String, default: "", onChange: reload });
	const { BooleanField, NumberField, SchemaField } = foundry.data.fields;
	addSetting("selector", {
		scope: "user",
		type: new SchemaField({
			enabled: new BooleanField({ initial: true }),
			timestamp: new NumberField({ nullable: false, initial: 0 })
		})
	});

	applyHighlight();
}

/** Aplica a cor do marca-texto dos diários. */
export function applyHighlight() {
	const color = game.settings.get(MODULE_ID, "JournalHighlightColor") || "#ffb400";
	const opacity = game.settings.get(MODULE_ID, "JournalHighlight");
	document.documentElement.style.setProperty("--arkh-highlight", `color-mix(in srgb, ${color} ${opacity}%, transparent)`);
}

