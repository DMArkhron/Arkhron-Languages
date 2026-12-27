export const MODULE_ID = "arkhron-languages";
export const TITLE = "Arkhron - Languages";

/** Flag da mensagem que guarda a chave do idioma falado. */
export const FLAG = "language";

/** Classe dos trechos em outro idioma dentro de diários e descrições. */
export const JOURNAL_CLASS = "arkh-journal";

/** Aceita também os trechos criados com o Polyglot, para não perder diários antigos. */
export const JOURNAL_SELECTOR = "span.arkh-journal[data-language], span.arkhron-journal[data-language], span.polyglot-journal[data-language]";

/** Flag do ator com os idiomas marcados pelo botão do módulo. Funciona em qualquer sistema. */
export const ACTOR_FLAG = "languages";

/** Modos de embaralhamento. Mesmos três modos do Polyglot. */
export const RNG_MODES = {
	default: "ARKHRON_LANG.Rng.default",
	unique: "ARKHRON_LANG.Rng.unique",
	none: "ARKHRON_LANG.Rng.none"
};

/** Atalhos de leitura e gravação das configurações do módulo. */
export const getSetting = (key) => game.settings.get(MODULE_ID, key);
export const setSetting = (key, value) => game.settings.set(MODULE_ID, key, value);

/** Texto -> chave: "Língua d'Água" => "lingua_d_agua". Usada em TODO lugar que gera chave de idioma. */
export function slugify(text) {
	return String(text ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, "_")
		.replace(/^_+|_+$/g, "");
}

/** Troca as letras cujo símbolo não deve aparecer naquele alfabeto (ver "swap" em Fonts.js). */
export function swapLetters(text, font) {
	return font?.swap ? Array.from(text, (char) => font.swap[char] ?? char).join("") : text;
}

const LATIN = {
	а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", к: "k", л: "l", м: "m", н: "n", о: "o",
	п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
	э: "e", ю: "yu", я: "ya", ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l"
};

/** Tira acentos e passa o cirílico para letras comuns: os alfabetos de runas só têm A-Z e 0-9. */
export function toLatin(text) {
	return Array.from(String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, ""), (char) => {
		const lower = char.toLowerCase();
		const latin = LATIN[lower];
		if (latin === undefined) return char;
		return char === lower ? latin : latin.toUpperCase();
	}).join("");
}

/** Nome do idioma só com letras simples, para servir de amostra do alfabeto. */
export function sampleText(label, font) {
	return swapLetters(toLatin(slugify(label)).replaceAll("_", " "), font);
}

export function escapeHTML(text) {
	return String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
