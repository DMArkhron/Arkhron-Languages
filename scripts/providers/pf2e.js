import ConfigLanguageProvider, { toList } from "./templates/Config.js";
import { getSetting } from "../constants.js";

/**
 * Pathfinder 2e (sistema "pf2e"). Idiomas em actor.system.details.languages.value.
 * "common" é um apelido: representa o idioma comum da campanha (Taldano, por padrão),
 * escolhido em Homebrew Elements. Os idiomas homebrew do sistema também são lidos.
 */
export default class pf2eLanguageProvider extends ConfigLanguageProvider {
	defaultFonts = {
		adlet: "Elder Futhark",
		aklo: "Avestan",
		alghollthu: "Linear A",
		anadi: "Ogham",
		"ancient-osiriani": "Meroitic",
		arboreal: "Caucasian Albanian",
		azlanti: "Tengwar",
		boggard: "Phoenician",
		caligni: "Carian",
		chthonian: "Old Persian",
		common: "Tengwar",
		cyclops: "Meroitic",
		daemonic: "Cuneiform",
		destrachan: "Linear A",
		diabolic: "Cuneiform",
		draconic: "Ugaritic",
		dwarven: "Runic",
		dziriak: "Deseret",
		elven: "Tengwar",
		empyrean: "Glagolitic",
		erutaki: "Old Turkic",
		fey: "Caucasian Albanian",
		garundi: "Cypriot",
		gnomish: "Runic",
		goblin: "Old Italic",
		grippli: "Phoenician",
		halfling: "Shavian",
		hallit: "Tengwar",
		iruxi: "Phoenician",
		jistkan: "Elbasan",
		jotun: "Meroitic",
		jyoti: "Glagolitic",
		kelish: "Old Turkic",
		kholo: "Old Italic",
		mwangi: "Tengwar",
		necril: "Carian",
		orcish: "Runic",
		osiriani: "Nabataean",
		petran: "Runic",
		protean: "Old Persian",
		pyric: "Runic",
		requian: "Nabataean",
		sakvroth: "Carian",
		shoanti: "Tengwar",
		shoony: "Runic",
		skald: "Elbasan",
		sphinx: "Nabataean",
		strix: "Cuneiform",
		sussuran: "Linear B",
		sylvan: "Caucasian Albanian",
		taldane: "Tengwar",
		tengu: "Oriental",
		thalassic: "Linear B",
		thassilonian: "Osmanya",
		tien: "Oriental",
		tripkee: "Phoenician",
		utopian: "Nabataean",
		varisian: "Tengwar",
		vudrani: "Cypriot",
		wildsong: "Ogham"
	};

	get config() {
		return CONFIG.PF2E?.languages;
	}

	#read(key) {
		try {
			return game.settings.get(game.system.id, key);
		} catch {
			return null;
		}
	}

	get #rarities() {
		return this.#read("homebrew.languageRarities");
	}

	/** Idioma que "common" representa. */
	get baseLanguage() {
		return this.#rarities?.commonLanguage || "common";
	}

	#getHomebrew() {
		return Object.fromEntries((this.#read("homebrew.languages") ?? []).map(({ id, value }) => [id, value]));
	}

	getSystemLanguages() {
		const unavailable = new Set(this.#rarities?.unavailable ?? []);
		const languages = { ...super.getSystemLanguages(), ...this.#getHomebrew() };
		if (this.baseLanguage !== "common") delete languages.common;
		for (const key of unavailable) delete languages[key];
		return languages;
	}

	/** Com "remover idiomas do sistema", ficam o comum da campanha e os homebrew. */
	getKeptLanguages() {
		const base = this.baseLanguage;
		return { [base]: super.getSystemLanguages()[base] ?? base, ...this.#getHomebrew() };
	}

	/** Só acrescenta: o PF2e descarta da ficha qualquer idioma que não esteja nesta lista. */
	syncSystemConfig(customLanguages) {
		super.getSystemLanguages();
		for (const [key, { label }] of Object.entries(customLanguages)) this.config[key] = label;
	}

	readActor(actor) {
		const unavailable = new Set(this.#rarities?.unavailable ?? []);
		const keys = toList(actor.system?.details?.languages?.value)
			.map((key) => (key === "common" ? this.baseLanguage : key))
			.filter((key) => !unavailable.has(key) && (!getSetting("replaceLanguages") || key in this.languages));
		return { keys, names: [] };
	}

	init() {
		const reload = (setting) => {
			if (setting.key?.startsWith(`${game.system.id}.homebrew.language`)) game.arkhronLanguages.reload();
		};
		Hooks.on("createSetting", reload);
		Hooks.on("updateSetting", reload);
	}

	filterUsers(ownedActors) {
		return this.filterParty(ownedActors, game.actors.party?.members?.map((actor) => actor.id));
	}
}
