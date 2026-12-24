import ConfigLanguageProvider, { toList } from "./templates/Config.js";

/** Pathfinder 1e (sistema "pf1"). Idiomas em actor.system.traits.languages. */
export default class pf1LanguageProvider extends ConfigLanguageProvider {
	defaultFonts = {
		aboleth: "Linear A",
		abyssal: "Old Persian",
		aklo: "Avestan",
		algollthu: "Linear A",
		anadi: "Ogham",
		aquan: "Linear B",
		arboreal: "Caucasian Albanian",
		auran: "Linear B",
		azlanti: "Tengwar",
		boggard: "Phoenician",
		caligni: "Carian",
		celestial: "Glagolitic",
		common: "Shavian",
		cyclops: "Meroitic",
		daemonic: "Cuneiform",
		dark: "Carian",
		destrachan: "Linear A",
		draconic: "Ugaritic",
		drowsign: "Egyptian",
		druidic: "Ogham",
		dwarven: "Runic",
		dziriak: "Deseret",
		elven: "Tengwar",
		erutaki: "Old Turkic",
		garundi: "Cypriot",
		giant: "Meroitic",
		gnoll: "Old Italic",
		gnome: "Runic",
		gnomish: "Runic",
		goblin: "Old Italic",
		grippli: "Phoenician",
		hallit: "Tengwar",
		ignan: "Runic",
		infernal: "Cuneiform",
		iruxi: "Phoenician",
		jistkan: "Elbasan",
		jotun: "Meroitic",
		jyoti: "Glagolitic",
		kelish: "Old Turkic",
		mwangi: "Tengwar",
		necril: "Carian",
		orc: "Runic",
		orcish: "Runic",
		polyglot: "Tengwar",
		protean: "Old Persian",
		requian: "Nabataean",
		shoanti: "Tengwar",
		shoony: "Runic",
		skald: "Elbasan",
		sphinx: "Nabataean",
		strix: "Cuneiform",
		sylvan: "Caucasian Albanian",
		taldane: "Tengwar",
		tengu: "Oriental",
		terran: "Runic",
		thassilonian: "Osmanya",
		tien: "Oriental",
		treant: "Caucasian Albanian",
		undercommon: "Carian",
		utopian: "Nabataean",
		varisian: "Tengwar",
		vegepygmy: "Old Italic",
		vudrani: "Cypriot"
	};

	get config() {
		return CONFIG.PF1?.languages ?? globalThis.pf1?.config?.languages;
	}

	/** "total" e "customTotal" já somam os idiomas dados por raça, itens e efeitos. */
	readActor(actor) {
		const data = actor.system?.traits?.languages;
		if (!data) return { keys: [], names: [] };
		return {
			keys: toList(data.total ?? data.value),
			names: toList(data.customTotal ?? data.custom)
		};
	}
}
