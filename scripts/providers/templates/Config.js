import LanguageProvider from "./Base.js";
import { slugify } from "../../constants.js";

/** Aceita o que os sistemas usam para listas: Array, Set, texto separado por ; ou vazio. */
export function toList(value) {
	if (!value) return [];
	if (typeof value === "string") return value.split(/[;,]/).map((part) => part.trim()).filter(Boolean);
	if (typeof value[Symbol.iterator] === "function") return [...value].filter((part) => typeof part === "string" && part.trim());
	return [];
}

/**
 * Sistemas que têm uma lista de idiomas (chave => nome) e marcam os escolhidos na ficha.
 * Cada sistema só precisa dizer onde fica a lista (config) e onde ficam os idiomas do ator (readActor).
 */
export default class ConfigLanguageProvider extends LanguageProvider {
	#original = null;

	/** Objeto do sistema com { chave: nome }. */
	get config() {
		return null;
	}

	/** @returns {{keys: string[], names: string[]}} chaves marcadas e nomes digitados à mão */
	readActor(actor) {
		return { keys: [], names: [] };
	}

	getSystemLanguages() {
		this.#original ??= { ...(this.config ?? {}) };
		return Object.fromEntries(Object.entries(this.#original).map(([key, label]) => [key, game.i18n.localize(label)]));
	}

	syncSystemConfig(customLanguages) {
		const config = this.config;
		if (!config) return;
		this.#original ??= { ...config };
		const next = this.replacesSystem ? {} : { ...this.#original };
		for (const [key, { label }] of Object.entries(customLanguages)) next[key] = label;
		// Altera o próprio objeto, porque o sistema pode guardar referências a ele.
		for (const key of Object.keys(config)) if (!(key in next)) delete config[key];
		Object.assign(config, next);
	}

	getUserLanguages(actor) {
		const { keys, names } = this.readActor(actor);
		const known = new Set();
		for (const key of keys) {
			const found = key in this.languages ? key : this.findLanguage(key);
			if (found) known.add(found);
			// Chave do sistema que saiu da lista (idiomas reais ligados) não conta.
			else if (!this.replacesSystem) known.add(slugify(key));
		}
		// Nome digitado que não está cadastrado vale como idioma mesmo assim.
		for (const name of names) known.add(this.findLanguage(name) || slugify(name));
		known.delete("");
		return [known, new Set(known)];
	}
}
