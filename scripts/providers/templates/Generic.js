import LanguageProvider from "./Base.js";

/** Leitura genérica, para sistemas parecidos com o D&D que não têm provedor próprio. */
export default class GenericLanguageProvider extends LanguageProvider {
	get #config() {
		return CONFIG[game.system.id.toUpperCase()];
	}

	getSystemLanguages() {
		const source = this.#config?.languages ?? {};
		const entries = Array.isArray(source) ? source.map((label) => [String(label).toLowerCase(), label]) : Object.entries(source);
		const languages = {};
		for (const [key, value] of entries) {
			const label = typeof value === "string" ? value : value?.label;
			if (label) languages[key] = game.i18n.localize(label);
		}
		return languages;
	}

	getUserLanguages(actor) {
		const known = new Set();
		const data = actor.system?.traits?.languages ?? actor.system?.languages;
		const value = data?.value ?? data;
		if (typeof value === "string" || value?.[Symbol.iterator]) {
			for (const lang of typeof value === "string" ? value.split(/[,;]/) : value) {
				if (typeof lang === "string") known.add(this.findLanguage(lang) || lang);
			}
		}
		for (const lang of String(data?.custom ?? "").split(/[,;]/)) {
			const key = this.findLanguage(lang);
			if (key) known.add(key);
		}
		return [known, new Set(known)];
	}
}
