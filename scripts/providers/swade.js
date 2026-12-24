import SkillLanguageProvider from "./templates/Skill.js";
import { getSetting } from "../constants.js";

/**
 * Savage Worlds (sistema "swade"). Idiomas são perícias, como "Language (Elven)".
 * Opcional: uma Estatística Adicional com a lista de idiomas separada por vírgula.
 */
export default class swadeLanguageProvider extends SkillLanguageProvider {
	get settings() {
		return {
			languageStat: { type: String, default: "", onChange: () => game.arkhronLanguages?.reload() }
		};
	}

	readItem(item) {
		const name = super.readItem(item);
		if (name) return name;
		// Perícia traduzida ou renomeada: o código "language-elven" continua o mesmo.
		const id = String(item.system?.swid ?? "");
		return item.type === "skill" && /^language-./.test(id) ? String(item.name).trim() : "";
	}

	readActor(actor) {
		const names = super.readActor(actor);
		const stat = getSetting("languageStat")?.trim();
		const value = stat ? actor.system?.additionalStats?.[stat]?.value : "";
		for (const name of String(value ?? "").split(/[,;]/)) if (name.trim()) names.push(name.trim());
		return names;
	}
}
