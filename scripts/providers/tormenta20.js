import ConfigLanguageProvider, { toList } from "./templates/Config.js";

/**
 * Tormenta20 (sistema "tormenta20"). Personagens: actor.system.tracos.idiomas.
 * As ameaças não têm esse campo; quando houver, o texto de detalhes.idiomas é usado.
 */
export default class tormenta20LanguageProvider extends ConfigLanguageProvider {
	defaultFonts = {
		abissal: "Old Persian",
		anao: "Runic",
		aquan: "Linear B",
		auran: "Linear B",
		celestial: "Glagolitic",
		comum: "Shavian",
		draconico: "Ugaritic",
		elfico: "Tengwar",
		gigante: "Meroitic",
		gnoll: "Old Italic",
		goblin: "Old Italic",
		hynne: "Shavian",
		ignan: "Linear B",
		infernal: "Cuneiform",
		orc: "Runic",
		silvestre: "Caucasian Albanian",
		taurico: "Old Italic",
		terran: "Linear B"
	};

	baseLanguage = "comum";

	get config() {
		return CONFIG.T20?.idiomas;
	}

	readActor(actor) {
		const data = actor.system?.tracos?.idiomas ?? actor.system?.detalhes?.idiomas;
		if (!data) return { keys: [], names: [] };
		if (typeof data === "string") return { keys: [], names: toList(data) };
		return { keys: toList(data.value), names: toList(data.custom) };
	}

	/** A lista de idiomas da ficha vem desligada no sistema. Avisa o Mestre, senão ninguém consegue marcar. */
	ready() {
		if (!game.user.isGM) return;
		try {
			if (game.settings.get("tormenta20", "enableLanguages") === false) {
				ui.notifications.warn("ARKHRON_LANG.T20LanguagesOff", { localize: true });
			}
		} catch {
			// Versão do sistema sem essa opção.
		}
	}
}
