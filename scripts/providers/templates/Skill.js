import LanguageProvider from "./Base.js";
import { getSetting, slugify } from "../../constants.js";

/** "Language (French)", "Língua (Francês)", "Outra Língua (Francês)", "Idioma: Francês"... */
const NAME = /^(?:outra\s+|other\s+|own\s+)?(?:languages?|idiomas?|l[ií]nguas?|langues?|sprachen?|linguaggio|lengua|язык)\s*(?:\((.+)\)|[:–-]\s*(.+))$/iu;

/** Nomes que ainda não dizem qual é o idioma. */
const PLACEHOLDER = /^(any|other|qualquer|outra|specify|especificar|\?+|\.+|x+)$/i;
const OWN = /^(own|native|nativa|materna|pr[oó]pria|materne|madre|родной)$/iu;

/** Alfabetos sugeridos para idiomas comuns nestes jogos, em português e inglês. */
const KNOWN_FONTS = [
	[/^(ingles|english|frances|french|espanhol|spanish|latim|latin|alemao|german|italiano|italian)/, "Gothic"],
	[/^(russo|russian|ucraniano|polones|polish|tcheco|czech|bulgaro)/, "Glagolitic"],
	[/^(chines|chinese|mandarim|mandarin|cantones)/, "Oriental"],
	[/^(japones|japanese|coreano|korean)/, "Oriental"],
	[/^(arabe|arabic|hebraico|hebrew|persa|farsi|turco|turkish|aramaico|aramaic|naacal)/, "Nabataean"],
	[/^(egipcio|egyptian|hieroglifo|hieroglyph|copta|coptic|grego|greek)/, "Meroitic"],
	[/^(asteca|aztec|nahuatl|maia|maya|quichua|quechua)/, "Meroitic"],
	[/^(nordico|norse|runico|runic|islandes)/, "Elder Futhark"],
	[/^(sinais|sign|libras)/, "Egyptian"],
	[/^(elfico|elven|elvish)/, "Tengwar"],
	[/^(anao|dwarven|dwarvish|dwarf)/, "Runic"],
	[/^(draconico|draconic)/, "Ugaritic"],
	[/^(orc|goblin)/, "Old Italic"],
	[/^(celestial|enoquiano|enochian)/, "Glagolitic"],
	[/^(infernal|abissal|abyssal)/, "Cuneiform"],
	[/^(aklo|rlyeh|r_lyeh|yithian|mi_go)/, "Avestan"]
];

/**
 * Sistemas em que cada idioma é uma perícia do personagem, sem lista fixa.
 * O módulo descobre os idiomas olhando as perícias de todos os atores do mundo.
 */
export default class SkillLanguageProvider extends LanguageProvider {
	/** Idioma falado por todos, enquanto o Mestre não define um idioma padrão real. */
	baseLanguage = "common";

	customHint = "ARKHRON_LANG.Config.customHintSkill";

	/** chave => nome, acumulado durante a sessão */
	#found = new Map();

	/** Diz se um item é uma perícia de idioma e qual. Os sistemas completam esta regra. */
	readItem(item) {
		const match = String(item.flags?.babele?.originalName ?? item.name ?? "").trim().match(NAME);
		return match ? (match[1] ?? match[2]).trim() : "";
	}

	/** Nomes de idiomas de um ator. "" representa a língua nativa sem nome. */
	readActor(actor) {
		const names = [];
		for (const item of actor.items ?? []) {
			const name = this.readItem(item);
			if (!name || PLACEHOLDER.test(name)) continue;
			names.push(OWN.test(name) ? "" : name);
		}
		return names;
	}

	getSystemLanguages() {
		const languages = {};
		if (!getSetting("defaultLanguage")) languages.common = game.i18n.localize("ARKHRON_LANG.TableLanguage");
		for (const [key, name] of this.#found) languages[key] = name;
		return languages;
	}

	/** Com os idiomas reais ligados, sobram só os que não são reais, como "Aklo". */
	getWorldExtras() {
		return Object.fromEntries([...this.#found].filter(([, name]) => !LanguageProvider.findWorldLanguage(name)));
	}

	getKeptLanguages() {
		return this.getSystemLanguages();
	}

	/** Procura idiomas novos nas fichas. Devolve true se a lista mudou. */
	discover() {
		const actors = new Set(game.actors ?? []);
		for (const token of canvas?.tokens?.placeables ?? []) if (token.actor) actors.add(token.actor);
		let changed = false;
		const add = (name) => {
			const key = slugify(name);
			if (!key || this.findLanguage(name) || this.#found.has(key)) return;
			this.#found.set(key, name.charAt(0).toUpperCase() + name.slice(1));
			changed = true;
		};
		add(getSetting("defaultLanguage")?.trim() ?? "");
		for (const actor of actors) for (const name of this.readActor(actor)) add(name);
		return changed;
	}

	getStandardFont(key, set = this.isWorld ? "world" : "fantasy") {
		if (set === "world") return super.getStandardFont(key, set);
		return KNOWN_FONTS.find(([pattern]) => pattern.test(key))?.[1] ?? super.getStandardFont(key, set);
	}

	getUserLanguages(actor) {
		const known = new Set();
		for (const name of this.readActor(actor)) {
			known.add(name ? this.findLanguage(name) || slugify(name) : this.defaultLanguage);
		}
		// O idioma da mesa vale para todos. Sem nenhum idioma na ficha, devolve vazio (regra geral do módulo).
		if (known.size && this.languages.common && !getSetting("defaultLanguage")) known.add("common");
		known.delete("");
		return [known, new Set(known)];
	}
}
