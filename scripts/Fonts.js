import { MODULE_ID } from "./constants.js";

/**
 * Alfabetos que acompanham o módulo. Todos têm licença que permite redistribuir: ver fonts/LICENSES.md.
 * Os arquivos "Arkhron..." foram gerados a partir das fontes Noto, com os símbolos ligados às letras comuns.
 *
 * fontSize: tamanho em %. alphabeticOnly: a fonte não tem números próprios.
 * swap: { a: "b" } troca um símbolo que não deve aparecer.
 * logographical: um símbolo vale por mais de uma letra, então o texto é encurtado pela metade.
 *
 * Para criar uma runa própria: coloque o arquivo em fonts/, acrescente uma linha aqui
 * e um @font-face em styles/fonts.css.
 */
export const FONTS = {
	"Avestan": { fontFamily: "ArkhronAvestan", fontSize: 200, file: "ArkhronAvestan.woff2" },
	"Carian": { fontFamily: "ArkhronCarian", fontSize: 200, file: "ArkhronCarian.woff2" },
	"Caucasian Albanian": { fontFamily: "ArkhronCaucasianAlbanian", fontSize: 200, file: "ArkhronCaucasianAlbanian.woff2" },
	"Cuneiform": { fontFamily: "ArkhronCuneiform", fontSize: 200, file: "ArkhronCuneiform.woff2" },
	"Cypriot": { fontFamily: "ArkhronCypriot", fontSize: 200, file: "ArkhronCypriot.woff2" },
	"Deseret": { fontFamily: "ArkhronDeseret", fontSize: 200, file: "ArkhronDeseret.woff2" },
	"Egyptian": { fontFamily: "ArkhronEgyptian", fontSize: 200, file: "ArkhronEgyptian.woff2" },
	"Elbasan": { fontFamily: "ArkhronElbasan", fontSize: 200, file: "ArkhronElbasan.woff2" },
	"Elder Futhark": { fontFamily: "ElderFuthark", fontSize: 350, file: "ElderFutharkFS.ttf" },
	"Glagolitic": { fontFamily: "ArkhronGlagolitic", fontSize: 200, file: "ArkhronGlagolitic.woff2" },
	"Gothic": { fontFamily: "ArkhronGothic", fontSize: 200, file: "ArkhronGothic.woff2", alphabeticOnly: true },
	"Linear A": { fontFamily: "ArkhronLinearA", fontSize: 200, file: "ArkhronLinearA.woff2" },
	"Linear B": { fontFamily: "ArkhronLinearB", fontSize: 200, file: "ArkhronLinearB.woff2" },
	"Lycian": { fontFamily: "ArkhronLycian", fontSize: 200, file: "ArkhronLycian.woff2", alphabeticOnly: true },
	"Meroitic": { fontFamily: "ArkhronMeroitic", fontSize: 200, file: "ArkhronMeroitic.woff2", alphabeticOnly: true },
	"MusiQwik": { fontFamily: "MusiQwik", fontSize: 200, file: "MusiQwik.ttf" },
	"Nabataean": { fontFamily: "ArkhronNabataean", fontSize: 200, file: "ArkhronNabataean.woff2", alphabeticOnly: true },
	"Ny Stormning": { fontFamily: "NyStormning", fontSize: 160, file: "NyStormning.otf" },
	"Ogham": { fontFamily: "ArkhronOgham", fontSize: 200, file: "ArkhronOgham.woff2", alphabeticOnly: true },
	"Old Italic": { fontFamily: "ArkhronOldItalic", fontSize: 200, file: "ArkhronOldItalic.woff2", alphabeticOnly: true },
	"Old Permic": { fontFamily: "ArkhronOldPermic", fontSize: 200, file: "ArkhronOldPermic.woff2" },
	"Old Persian": { fontFamily: "ArkhronOldPersian", fontSize: 200, file: "ArkhronOldPersian.woff2" },
	"Old Turkic": { fontFamily: "ArkhronOldTurkic", fontSize: 200, file: "ArkhronOldTurkic.woff2" },
	"Oriental": { fontFamily: "Oriental", fontSize: 130, file: "Oriental.ttf", logographical: true },
	"Osmanya": { fontFamily: "ArkhronOsmanya", fontSize: 200, file: "ArkhronOsmanya.woff2" },
	"Phoenician": { fontFamily: "ArkhronPhoenician", fontSize: 200, file: "ArkhronPhoenician.woff2", alphabeticOnly: true },
	"Runic": { fontFamily: "ArkhronRunic", fontSize: 200, file: "ArkhronRunic.woff2" },
	"Shavian": { fontFamily: "ArkhronShavian", fontSize: 200, file: "ArkhronShavian.woff2" },
	"Tengwar": { fontFamily: "Tengwar", fontSize: 200, file: "Tengwar.ttf" },
	"Ugaritic": { fontFamily: "ArkhronUgaritic", fontSize: 200, file: "ArkhronUgaritic.woff2", alphabeticOnly: true }
};

/**
 * Escritas do mundo real. script: regra em world/scripts.js. O texto sai com as letras verdadeiras da escrita.
 * O latino usa a própria fonte do chat.
 */
export const WORLD_FONTS = {
	"Latin": { fontFamily: "inherit", fontSize: 100, script: "latin" },
	"Cyrillic": { fontFamily: "ArkhronWorldCyrillic", fontSize: 100, script: "cyrillic", file: "ArkhronWorldCyrillic.woff2" },
	"Greek": { fontFamily: "ArkhronWorldGreek", fontSize: 100, script: "greek", file: "ArkhronWorldGreek.woff2" },
	"Arabic": { fontFamily: "ArkhronWorldArabic", fontSize: 110, script: "arabic", file: "ArkhronWorldArabic.woff2" },
	"Hebrew": { fontFamily: "ArkhronWorldHebrew", fontSize: 100, script: "hebrew", file: "ArkhronWorldHebrew.woff2" },
	"Devanagari": { fontFamily: "ArkhronWorldDevanagari", fontSize: 110, script: "devanagari", file: "ArkhronWorldDevanagari.woff2" },
	"Bengali": { fontFamily: "ArkhronWorldBengali", fontSize: 110, script: "bengali", file: "ArkhronWorldBengali.woff2" },
	"Tamil": { fontFamily: "ArkhronWorldTamil", fontSize: 100, script: "tamil", file: "ArkhronWorldTamil.woff2" },
	"Thai": { fontFamily: "ArkhronWorldThai", fontSize: 100, script: "thai", file: "ArkhronWorldThai.woff2" },
	"Tibetan": { fontFamily: "ArkhronWorldTibetan", fontSize: 110, script: "tibetan", file: "ArkhronWorldTibetan.woff2" },
	"Georgian": { fontFamily: "ArkhronWorldGeorgian", fontSize: 100, script: "georgian", file: "ArkhronWorldGeorgian.woff2" },
	"Armenian": { fontFamily: "ArkhronWorldArmenian", fontSize: 100, script: "armenian", file: "ArkhronWorldArmenian.woff2" },
	"Ethiopic": { fontFamily: "ArkhronWorldEthiopic", fontSize: 100, script: "ethiopic", file: "ArkhronWorldEthiopic.woff2" },
	"Japanese": { fontFamily: "ArkhronWorldJapanese", fontSize: 100, script: "japanese", file: "ArkhronWorldJapanese.woff2" },
	"Chinese": { fontFamily: "ArkhronWorldChinese", fontSize: 100, script: "chinese", file: "ArkhronWorldChinese.woff2" },
	"Korean": { fontFamily: "ArkhronWorldKorean", fontSize: 100, script: "korean", file: "ArkhronWorldKorean.woff2" }
};

/** Alfabetos das versões até a 0.4.0 => substituto atual. Mantém as escolhas já salvas no mundo. */
export const FONT_ALIASES = {
	"Ar Ciela": "Linear A",
	"Aztec": "Meroitic",
	"Barazhad": "Old Persian",
	"Celestial": "Glagolitic",
	"Daedra": "Lycian",
	"Dark Eldar": "Cypriot",
	"Davek": "Runic",
	"Dethek": "Runic",
	"Dragon Alphabet": "Old Persian",
	"Eltharin": "Avestan",
	"Espruar": "Tengwar",
	"Finger Alphabet": "Egyptian",
	"Floki": "Elder Futhark",
	"High Drowic": "Carian",
	"Highschool Runes": "Old Turkic",
	"Infernal": "Cuneiform",
	"Iokharic": "Ugaritic",
	"Jungle Slang": "Ogham",
	"Kargi": "Old Italic",
	"Kremlin Premier": "Glagolitic",
	"Mage Script": "Osmanya",
	"Maras Eye": "Nabataean",
	"Meroitic Demotic": "Meroitic",
	"Miroslav Normal": "Gothic",
	"Olde English": "Gothic",
	"Olde Espruar": "Caucasian Albanian",
	"Olde Thorass": "Linear B",
	"Ophidian": "Avestan",
	"Ork Glyphs": "Old Italic",
	"Pulsian": "Deseret",
	"Qijomi": "Cypriot",
	"Reanaarian": "Nabataean",
	"Rellanic": "Old Permic",
	"Saurian": "Linear A",
	"Scrapbook Chinese": "Oriental",
	"Semphari": "Phoenician",
	"Skaven": "Lycian",
	"Thassilonian": "Osmanya",
	"Thorass": "Shavian",
	"Tuzluca": "Old Turkic",
	"Valmaric": "Elbasan"
};

/** Definições no formato do Foundry, para usar os alfabetos em desenhos e no editor. */
export function getFontDefinitions() {
	return Object.fromEntries(Object.values({ ...FONTS, ...WORLD_FONTS }).filter(({ file }) => file).map(({ fontFamily, file }) => [fontFamily, {
		editor: true,
		fonts: [{ urls: [`modules/${MODULE_ID}/fonts/${file}`] }]
	}]));
}
