import LanguageProvider from "./templates/Base.js";
import { getSetting, slugify } from "../constants.js";

/** Categoria criada na ficha para os idiomas próprios do mundo. */
const CATEGORY = "arkhron";

/**
 * D&D 5e (sistema "dnd5e"). Na ficha os idiomas ficam em:
 *   actor.system.traits.languages.value   -> Set de chaves ("common", "draconic"...) ou "ALL"
 *   actor.system.traits.languages.custom  -> texto livre do campo Especial, separado por ";"
 * A lista de idiomas do sistema vem de CONFIG.DND5E.languages, uma árvore com
 * categorias (standard, exotic) e grupos (primordial -> aquan, auran, ignan, terran).
 */
export default class dnd5eLanguageProvider extends LanguageProvider {
	/** Alfabeto sugerido para cada idioma. */
	defaultFonts = {
		aarakocra: "Linear B",
		abyssal: "Cuneiform",
		aquan: "Old Persian",
		auran: "Old Persian",
		cant: "Shavian",
		celestial: "Glagolitic",
		common: "Shavian",
		deep: "Linear A",
		draconic: "Ugaritic",
		druidic: "Ogham",
		dwarvish: "Runic",
		elvish: "Tengwar",
		giant: "Elder Futhark",
		gith: "Deseret",
		gnoll: "Phoenician",
		gnomish: "Old Turkic",
		goblin: "Old Italic",
		halfling: "Shavian",
		ignan: "Old Persian",
		infernal: "Cuneiform",
		orc: "Old Italic",
		primordial: "Old Persian",
		sign: "Egyptian",
		sylvan: "Caucasian Albanian",
		terran: "Old Persian",
		undercommon: "Carian"
	};

	/** Chave de grupo ou categoria => todas as chaves abaixo dela. */
	#descendants = new Map();

	/** Cópia da árvore original, para desfazer "remover idiomas do sistema" sem recarregar. */
	#original = null;

	get settings() {
		return {
			specialLanguage: { type: String, default: "" }
		};
	}

	getSystemLanguages() {
		this.#original ??= { ...CONFIG.DND5E.languages };
		const languages = {};
		this.#descendants.clear();
		const visit = (key, node) => {
			const label = typeof node === "string" ? node : node?.label;
			const below = [];
			for (const [childKey, child] of Object.entries(node?.children ?? {})) below.push(...visit(childKey, child));
			if (below.length) this.#descendants.set(key, below);
			// Categorias como "standard" têm selectable: false: agrupam, mas não são idiomas.
			if (typeof node === "object" && node?.selectable === false) return below;
			languages[key] = label ? game.i18n.localize(label) : key;
			return [key, ...below];
		};
		for (const [key, node] of Object.entries(this.#original)) if (key !== CATEGORY) visit(key, node);
		return languages;
	}

	syncSystemConfig(customLanguages) {
		this.#original ??= { ...CONFIG.DND5E.languages };
		const config = getSetting("replaceLanguages") ? {} : { ...this.#original };
		delete config[CATEGORY];
		const children = Object.fromEntries(Object.entries(customLanguages).map(([key, { label }]) => [key, label]));
		if (Object.keys(children).length) {
			config[CATEGORY] = {
				label: game.i18n.localize("ARKHRON_LANG.SheetCategory"),
				selectable: false,
				children
			};
		}
		CONFIG.DND5E.languages = config;
	}

	getUserLanguages(actor) {
		const known = new Set();
		const traits = actor.system?.traits?.languages;
		if (!traits) return [known, new Set()];
		const addAll = () => Object.keys(this.languages).forEach((key) => known.add(key));

		for (const key of traits.value ?? []) {
			if (key === "ALL") {
				addAll();
				continue;
			}
			if (key in this.languages) known.add(key);
			for (const child of this.#descendants.get(key) ?? []) if (child in this.languages) known.add(child);
		}

		for (const part of String(traits.custom ?? "").split(/[;,]/)) this.#readSpecial(part.trim(), known, addAll);
		return [known, new Set(known)];
	}

	/**
	 * Interpreta um trecho do campo Especial, em português ou inglês. Exemplos:
	 *   "Etharico" · "todos os idiomas" · "entende Élfico mas não fala" · "any one language (usually Common)"
	 */
	#readSpecial(text, known, addAll) {
		if (!text) return;
		const direct = this.findLanguage(text);
		if (direct) {
			known.add(direct);
			return;
		}
		if (/\b(em vida|in life|criador|creator)\b/i.test(text)) {
			const special = this.findLanguage(getSetting("specialLanguage")) || this.defaultLanguage;
			if (special) known.add(special);
			return;
		}
		if (/^(all|todos|todas)\b/i.test(text)) {
			addAll();
			return;
		}
		const usually = text.match(/(?:usually|geralmente|normalmente)\s+([^)]+)/i)?.[1];
		const understands = text.match(/^(?:understands|entende|compreende)\s+(.+?)(?:\s+(?:but|mas)\b.*)?$/i)?.[1];
		const plus = text.match(/^(.+?)\s+(?:plus|mais)\s/i)?.[1];
		// Nome escrito à mão que não está cadastrado: vale como idioma mesmo assim (como no Polyglot).
		if (!usually && !understands && !plus && /^[\p{L}'’\- ]{2,40}$/u.test(text) && text.split(/\s+/).length <= 3) {
			known.add(slugify(text));
			return;
		}
		for (const candidate of [usually, understands, plus]) {
			for (const name of String(candidate ?? "").split(/\s+(?:and|e)\s+/i)) {
				const key = this.findLanguage(name);
				if (key) known.add(key);
			}
		}
	}

	/** Se houver um Grupo principal definido, só os jogadores dele aparecem no seletor. */
	filterUsers(ownedActors) {
		let members;
		try {
			members = game.settings.get("dnd5e", "primaryParty")?.actor?.system?.members;
		} catch {
			// Versão do sistema sem Grupo principal.
		}
		return this.filterParty(ownedActors, members?.ids);
	}
}
