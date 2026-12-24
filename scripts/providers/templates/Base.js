import { FONTS, FONT_ALIASES } from "../../Fonts.js";
import { getSetting, slugify } from "../../constants.js";
import { hashString } from "../../scramble.js";

/** Para idiomas sem alfabeto sugerido: cada um recebe sempre o mesmo, mas diferente dos outros. */
const SPARE_FONTS = ["Avestan", "Carian", "Cypriot", "Deseret", "Elbasan", "Lycian", "Meroitic", "Nabataean", "Old Italic", "Old Permic", "Old Persian", "Old Turkic", "Osmanya", "Phoenician"];

/**
 * Classe base dos provedores de idioma (mesmo papel do LanguageProvider do Polyglot).
 * Um provedor ensina o módulo a: 1) listar os idiomas do sistema; 2) ler os idiomas de um ator.
 */
export default class LanguageProvider {
	constructor(id) {
		this.id = id;
	}

	/** Alfabeto usado quando o idioma não tem um definido. */
	defaultFont = "Shavian";

	/** Chave do idioma padrão (preenchida por getDefaultLanguage). */
	defaultLanguage = "";

	/** Alfabetos disponíveis: nome => { fontFamily, fontSize, alphabeticOnly, logographical } */
	fonts = {};

	/** Idiomas disponíveis: chave => { label, font, rng, custom } */
	languages = {};

	/** Alfabeto sugerido para cada idioma do sistema: chave => nome do alfabeto. */
	defaultFonts = {};

	/** Idioma padrão quando o Mestre não define outro. */
	get baseLanguage() {
		return "common";
	}

	/** Texto de ajuda dos idiomas próprios na janela de configuração. */
	customHint = "ARKHRON_LANG.Config.customHint";

	/** Chamado em "init" e em "ready", para o que for específico do sistema. */
	init() {}

	ready() {}

	/** Procura idiomas novos nas fichas. Devolve true se a lista precisa ser remontada. */
	discover() {
		return false;
	}

	/** Alfabeto padrão de um idioma. */
	getStandardFont(key) {
		return this.defaultFonts[key] ?? SPARE_FONTS[hashString(key) % SPARE_FONTS.length];
	}

	/** Configurações extras do provedor. */
	get settings() {
		return {};
	}

	/** Lê os idiomas do sistema. Devolve { chave: rótulo }. */
	getSystemLanguages() {
		return {};
	}

	/** Idiomas que continuam valendo com "Remover idiomas do sistema". */
	getKeptLanguages() {
		return {};
	}

	/** Grava os idiomas próprios na configuração do sistema, para aparecerem na ficha. */
	syncSystemConfig(customLanguages) {}

	/** Remonta alfabetos e idiomas. Pode ser chamado a qualquer momento, sem recarregar o mundo. */
	load() {
		this.loadFonts();
		this.loadLanguages();
		this.getDefaultLanguage();
	}

	loadFonts() {
		const overrides = getSetting("Fonts") ?? {};
		const fonts = {};
		const add = (name, data) => {
			fonts[name] = {
				alphabeticOnly: false,
				logographical: false,
				...data,
				...(overrides[name] ?? {})
			};
		};
		for (const [name, data] of Object.entries(FONTS)) add(name, data);
		// Fontes adicionadas pelo Mestre em Configurações > Fontes Adicionais do Foundry.
		let coreFonts = {};
		try {
			coreFonts = game.settings.get("core", "fonts") ?? {};
		} catch {
			// Configuração ausente: segue só com os alfabetos do módulo.
		}
		for (const name of Object.keys(coreFonts)) {
			if (!(name in fonts)) add(name, { fontFamily: name, fontSize: 100 });
		}
		this.fonts = fonts;
	}

	loadLanguages() {
		const overrides = getSetting("Languages") ?? {};
		const custom = getSetting("customLanguageList") ?? {};
		const system = getSetting("replaceLanguages") ? this.getKeptLanguages() : this.getSystemLanguages();
		const languages = {};
		const add = (key, label, extra = {}) => {
			const chosen = overrides[key]?.font ?? extra.font ?? this.getStandardFont(key);
			languages[key] = {
				label,
				// Se o alfabeto escolhido foi removido, cai no padrão em vez de quebrar.
				font: [chosen, FONT_ALIASES[chosen], this.getStandardFont(key)].find((name) => name in this.fonts) ?? this.defaultFont,
				rng: overrides[key]?.rng ?? extra.rng ?? "default",
				custom: !!extra.custom
			};
		};
		for (const [key, label] of Object.entries(system)) add(key, label);
		for (const [key, data] of Object.entries(custom)) add(key, data.label, { ...data, custom: true });
		// Os três idiomas especiais também precisam existir para poderem ser marcados na ficha.
		const special = {};
		for (const setting of ["omniglot", "comprehendLanguages", "truespeech"]) {
			const label = getSetting(setting)?.trim();
			const key = slugify(label);
			if (!key || key in languages) continue;
			add(key, label);
			special[key] = { label };
		}
		this.languages = languages;
		this.syncSystemConfig({ ...custom, ...special });
	}

	/** Procura um idioma pela chave ou pelo nome. Devolve a chave ou "". */
	findLanguage(text) {
		const slug = slugify(text);
		if (!slug) return "";
		if (slug in this.languages) return slug;
		return Object.keys(this.languages).find((key) => slugify(this.languages[key].label) === slug) ?? "";
	}

	getDefaultLanguage() {
		this.defaultLanguage = this.findLanguage(getSetting("userDefaultLanguage"))
			|| this.findLanguage(getSetting("defaultLanguage"))
			|| (this.languages[this.baseLanguage] ? this.baseLanguage : Object.keys(this.languages)[0] ?? "");
		return this.defaultLanguage;
	}

	getLanguageFont(lang) {
		return this.languages[lang]?.font ?? this.getStandardFont(lang);
	}

	getLabel(lang) {
		const label = this.languages[lang]?.label ?? String(lang ?? "").replaceAll("_", " ");
		return label.charAt(0).toUpperCase() + label.slice(1);
	}

	/**
	 * Idiomas de um ator.
	 * @returns {[Set<string>, Set<string>]} [falados, escritos]
	 */
	getUserLanguages(actor) {
		return [new Set(), new Set()];
	}

	/** Usuários mostrados como pontos coloridos no seletor do Mestre. */
	filterUsers(ownedActors) {
		return game.users.filter((user) => !user.isGM);
	}

	/** Mantém só os jogadores que têm um personagem no grupo, se houver grupo. */
	filterParty(ownedActors, memberIds) {
		const users = LanguageProvider.prototype.filterUsers.call(this, ownedActors);
		const ids = new Set(memberIds ?? []);
		if (!ids.size) return users;
		return users.filter((user) => ownedActors.some((actor) => ids.has(actor.id) && actor.testUserPermission(user, "OWNER")));
	}

	/** Regra de leitura para textos escritos (diários). */
	conditions(lang) {
		return game.arkhronLanguages.knownLanguages.has(lang);
	}
}
