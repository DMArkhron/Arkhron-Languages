import { FONTS, FONT_ALIASES, WORLD_FONTS } from "../../Fonts.js";
import { getSetting, slugify } from "../../constants.js";
import { hashString } from "../../scramble.js";
import { NAME_ORDER, WORLD_LANGUAGES } from "../../world/languages.js";

/** Nome de um idioma real => chave, em qualquer uma das 7 línguas da interface. */
const WORLD_NAMES = new Map(Object.entries(WORLD_LANGUAGES).flatMap(([key, { names, native }]) =>
	[key, native, ...names].filter(Boolean).map((name) => [slugify(name), key])));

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

	/** O mundo usa os idiomas do planeta Terra, e não os do sistema? */
	get isWorld() {
		return getSetting("languageSet") === "world";
	}

	/** Os idiomas do sistema ficam de fora? */
	get replacesSystem() {
		return this.isWorld || getSetting("replaceLanguages");
	}

	/** Nome de um idioma real na língua da interface. */
	static getWorldLabel(key) {
		const { names } = WORLD_LANGUAGES[key];
		const index = NAME_ORDER.indexOf(String(game.i18n.lang).slice(0, 2));
		const name = names[index < 0 ? 1 : index];
		return name.charAt(0).toUpperCase() + name.slice(1);
	}

	/** Chave de um idioma real a partir do nome em qualquer língua ("Alemão", "German"...). */
	static findWorldLanguage(name) {
		return WORLD_NAMES.get(slugify(name)) ?? "";
	}

	/** Alfabeto padrão de um idioma. */
	getStandardFont(key, set = this.isWorld ? "world" : "fantasy") {
		if (set === "world" && WORLD_LANGUAGES[key]) return WORLD_LANGUAGES[key].font;
		if (set === "world") return "Latin";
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

	/** Idiomas que as fichas têm e que não estão na lista de idiomas reais. */
	getWorldExtras() {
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
		for (const [name, data] of Object.entries({ ...FONTS, ...WORLD_FONTS })) add(name, data);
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

	/**
	 * Monta a lista de um dos conjuntos: "fantasy" (idiomas do sistema) ou "world" (idiomas reais).
	 * A janela de configuração usa os dois, para o Mestre poder comparar antes de salvar.
	 */
	buildLanguages(set) {
		const world = set === "world";
		const overrides = getSetting(world ? "WorldLanguages" : "Languages") ?? {};
		const custom = getSetting("customLanguageList") ?? {};
		const system = world ? this.getWorldExtras() : getSetting("replaceLanguages") ? this.getKeptLanguages() : this.getSystemLanguages();
		const languages = {};
		const add = (key, label, extra = {}) => {
			const standard = this.getStandardFont(key, set);
			const chosen = overrides[key]?.font ?? extra.font ?? standard;
			languages[key] = {
				label,
				// Se o alfabeto escolhido foi removido, cai no padrão em vez de quebrar.
				font: [chosen, FONT_ALIASES[chosen], standard].find((name) => name in this.fonts) ?? this.defaultFont,
				rng: overrides[key]?.rng ?? extra.rng ?? "default",
				custom: !!extra.custom,
				world: !!extra.world
			};
		};
		if (world) for (const key of Object.keys(WORLD_LANGUAGES)) add(key, LanguageProvider.getWorldLabel(key), { world: true });
		for (const [key, label] of Object.entries(system)) if (!(key in languages)) add(key, label);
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
		return { languages, special, custom };
	}

	loadLanguages() {
		const { languages, special, custom } = this.buildLanguages(this.isWorld ? "world" : "fantasy");
		this.languages = languages;
		const world = Object.fromEntries(Object.entries(languages).filter(([, data]) => data.world));
		this.syncSystemConfig({ ...world, ...custom, ...special });
	}

	/** Procura um idioma pela chave ou pelo nome. Devolve a chave ou "". */
	findLanguage(text) {
		const slug = slugify(text);
		if (!slug) return "";
		if (slug in this.languages) return slug;
		const byLabel = Object.keys(this.languages).find((key) => slugify(this.languages[key].label) === slug);
		if (byLabel) return byLabel;
		const world = this.isWorld ? WORLD_NAMES.get(slug) : "";
		return world && world in this.languages ? world : "";
	}

	getDefaultLanguage() {
		this.defaultLanguage = this.findLanguage(getSetting("userDefaultLanguage"))
			|| this.findLanguage(getSetting("defaultLanguage"))
			|| (this.isWorld ? "english" : "")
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
