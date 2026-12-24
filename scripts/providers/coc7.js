import SkillLanguageProvider from "./templates/Skill.js";
import { getSetting } from "../constants.js";

/** Chamado de Cthulhu 7e (sistema "CoC7"). Cada idioma é uma perícia de especialização. */
export default class coc7LanguageProvider extends SkillLanguageProvider {
	get settings() {
		return {
			minimumSkill: { type: Number, default: 0, range: { min: 0, max: 100, step: 5 }, onChange: () => game.arkhronLanguages?.reload() }
		};
	}

	readItem(item) {
		if (item.type !== "skill") return "";
		const { skillName, specialization, properties } = item.system ?? {};
		// O código da perícia é sempre em inglês, qualquer que seja o idioma do Foundry.
		const id = String(item.flags?.CoC7?.cocidFlag?.id ?? "");
		const localized = game.i18n.localize("CoC7.LanguageSpecializationName").toLowerCase();
		const isLanguage = id.startsWith("i.skill.language") || (!!specialization && specialization.toLowerCase() === localized);
		const fromName = super.readItem(item);
		if (!isLanguage && !fromName) return "";

		// A língua nativa vale sempre; as outras precisam do valor mínimo configurado.
		const own = !!properties?.own || id === "i.skill.language-own";
		const value = Number(item.system?.value);
		if (!own && Number.isFinite(value) && value < getSetting("minimumSkill")) return "";

		const name = fromName || String(skillName || item.name || "").trim();
		// "Língua Nativa" sem o nome do idioma.
		if (own && /^(own|any|language|idioma|l[ií]ngua)\b/i.test(name)) return "own";
		return name;
	}
}
