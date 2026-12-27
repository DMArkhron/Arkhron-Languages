import { hashString, seededRandom } from "../scramble.js";
import { toLatin } from "../constants.js";

/**
 * Escritas do mundo real. Diferente das runas, aqui o texto sai com as letras verdadeiras de cada escrita,
 * porque o árabe precisa ligar as letras, o hindi precisa juntar vogal e consoante, e o hebraico corre da direita.
 *
 * O resultado é um texto INVENTADO, com a cara do idioma. Não é uma tradução e não quer dizer nada.
 *
 * type "alphabet": vogal vira vogal e consoante vira consoante.
 * type "abjad": quase só consoantes (árabe, hebraico).
 * type "abugida": consoante mais sinal de vogal (hindi, bengali, tâmil, tailandês).
 * type "syllabic": um símbolo a cada "ratio" letras (japonês, chinês, coreano, amárico, tibetano).
 */
export const SCRIPTS = {
	latin: {
		type: "alphabet", cased: true, sample: "Aa Bb Çç Ññ",
		vowels: "eeeaaaiioou", consonants: "ttnnssrrllddcmpbvgfhkz"
	},
	cyrillic: {
		type: "alphabet", cased: true, sample: "Аа Бб Жж Яя",
		vowels: "оооааееииуыяюэё", consonants: "ннттссррввллккммддппзбгчйжшхц"
	},
	greek: {
		type: "alphabet", cased: true, sample: "Αα Ββ Δδ Ωω", final: { σ: "ς" }, punctuation: { "?": ";" },
		vowels: "ααοοειιηυωάέίό", consonants: "ννσσττρρκκλλππμμδγθχφξβζψ"
	},
	armenian: {
		type: "alphabet", sample: "Աբգդեզ", punctuation: { ".": "։" },
		vowels: "աաաեեիոուէը", consonants: "նններրրմմկկտտսսլլհհդվբգյպքցխշծձճղթժզ"
	},
	georgian: {
		type: "alphabet", sample: "აბგდევ",
		vowels: "აააიიეეოუ", consonants: "ნნრრსსლლმმდდბბთთვვგგკხტშცჩქღძწჭყჯზჰპფჟ"
	},
	arabic: {
		type: "abjad", dir: "rtl", sample: "ابجد هوز", punctuation: { ",": "،", "?": "؟", ";": "؛" },
		vowels: "اااويي", consonants: "ررننممتتببدسعفقكلحجهشصطخزغثذضظ"
	},
	hebrew: {
		type: "abjad", dir: "rtl", sample: "אבגד הוז", final: { כ: "ך", מ: "ם", נ: "ן", פ: "ף", צ: "ץ" },
		vowels: "ייוווא", consonants: "ררללממננתתבבששההדדאכגחעקטספצז"
	},
	devanagari: {
		type: "abugida", sample: "अआइई कखग", punctuation: { ".": "।" },
		vowels: ["ा", "ा", "ि", "ी", "े", "ो", "ु", "ू", "", "", ""], initial: "अआइईउएओ", consonants: "ककररननततससममललहहपपयवदगजबचशभथखटडधष"
	},
	bengali: {
		type: "abugida", sample: "অআইঈ কখগ", punctuation: { ".": "।" },
		vowels: ["া", "া", "ি", "ী", "ে", "ো", "ু", "", "", ""], initial: "অআইউএও", consonants: "ররননতততককসসববললমমযদপহগজশটছখভধথ"
	},
	tamil: {
		type: "abugida", sample: "அஆஇஈ கஙச",
		vowels: ["ா", "ி", "ீ", "ு", "ு", "ே", "ை", "ோ", "", "", "்"], initial: "அஆஇஈஉஊஎஏஐஒஓ", consonants: "ககததததபபமமனனரரலலவவளளடடசநயணழறஞ"
	},
	thai: {
		type: "abugida", noSpaces: true, sample: "กขค งจฉ",
		vowels: ["า", "า", "ี", "ิ", "ุ", "ู", "ะ", "ั", "่", "้า", ""], initial: ["อา", "อี", "อุ", "เอ"], consonants: "กกนนรรมมททลลววสสคคบบดดยยงงปตหจชพผขซถฟ"
	},
	tibetan: {
		type: "syllabic", ratio: 3, joiner: "་", sample: "ཀཁགང", punctuation: { ".": "།", "!": "།", "?": "།", ",": "།" },
		chars: ["ཀ", "ཁ", "ག", "ང", "ཅ", "ཆ", "ཇ", "ཉ", "ཏ", "ཐ", "ད", "ན", "པ", "ཕ", "བ", "མ", "ཙ", "ཚ", "ཞ", "ཟ", "ཡ", "ར", "ལ", "ཤ", "ས", "ཧ", "ཀི", "ཀུ", "གི", "ངོ", "ཆེ", "ཉི", "དེ", "ནི", "པོ", "བུ", "མི", "མོ", "ཚེ", "ཞི", "ཡི", "རི", "ལོ", "ཤེ", "སུ", "ཧོ", "བོད", "ནས", "ལས", "དང", "ཡིན", "ཆུ"]
	},
	japanese: {
		type: "syllabic", ratio: 2, noSpaces: true, sample: "山川あいう", punctuation: { ".": "。", ",": "、", "!": "！", "?": "？", ":": "：" },
		head: "山川水火木金土日月星空雨風雪花草林森石竹糸車門東西南北春夏秋冬朝夕昼夜時年今先前後中上下左右内外大小高長早青白赤黒色音声言語話文字本書紙絵歌手足目耳口心力人友家町村道路駅店海島岸池波船馬鳥魚犬猫虫米茶見聞読行来帰歩走立休入出開始思考作使",
		chars: "のにをはがでともしたてなれいるすかまりあこうらきくさんえ"
	},
	chinese: {
		type: "syllabic", ratio: 2.5, noSpaces: true, sample: "山川日月星", punctuation: { ".": "。", ",": "，", "!": "！", "?": "？", ":": "：" },
		chars: "山川水火木金土日月星空雨风雪花草林森石竹车门东西南北春夏秋冬早晚时年今先前后中上下左右内外大小高长青白红色音声言语话文字本书纸画歌手足目耳口心力人友家城市道路店海岛岸湖波船马鸟鱼狗猫米茶菜看听读写行来回走立休入出开始思考作用好明和平安天地云光的是不在有了"
	},
	korean: {
		type: "syllabic", ratio: 2.2, sample: "가나다라마",
		chars: "가나다라마바사아자하고노도로모보소오조호구누두루무부수우주기니디리미비시이지치는은을를의에서한국말글집길물산강달별밤날봄눈꽃손문책방안인일원전정상생성선신실어여연영용유장중진천청"
	},
	ethiopic: {
		type: "syllabic", ratio: 2, sample: "ሀለመሰረ", punctuation: { ".": "።", ",": "፣", ";": "፤" },
		chars: "ለሉሊላሌልሎመሙሚማሜምሞሰሱሲሳሴስሶረሩሪራሬርሮበቡቢባቤብቦተቱቲታቴትቶነኑኒናኔንኖአኡኢኣእኦከኩኪካኬክኮወዊዋውየዩያይደዱዲዳዴድዶገጉጊጋጌግጎ"
	}
};

const list = (value) => (Array.isArray(value) ? value : Array.from(value ?? ""));
const isVowel = (char) => "aeiouy".includes(char);

/** Letras de uma escrita, com as típicas do idioma quando existirem. */
function getLetters(script, letters) {
	const data = SCRIPTS[script];
	return { vowels: list(letters?.[0] ?? data.vowels), consonants: list(letters?.[1] ?? data.consonants) };
}

/**
 * Transforma um texto em outro, inventado, com a escrita pedida.
 * @param {string} text
 * @param {object} options
 * @param {string} options.script    chave de SCRIPTS
 * @param {string[]} [options.letters] [vogais, consoantes] do idioma
 * @param {string} options.seed      semente do sorteio
 * @param {boolean} [options.cipher] cada letra vira sempre o mesmo símbolo
 */
export function worldText(text, { script, letters, seed, cipher = false }) {
	const data = SCRIPTS[script];
	const random = seededRandom(hashString(`${text}|${seed}`));
	const pick = (pool) => pool[Math.floor(random() * pool.length)];
	const pools = getLetters(script, letters);
	const table = cipher ? getCipher(script, pools, seed) : null;
	const word = (source) => {
		const latin = toLatin(source).toLowerCase().replace(/[^a-z]/g, "") || "a".repeat(Math.max(1, Math.ceil(Array.from(source).length)));
		if (table) return Array.from(latin, (char) => table[char]).join("");
		return WORDS[data.type](latin, data, pools, pick);
	};

	const parts = text.match(/[\p{L}\p{M}]+|\p{N}|[^\p{L}\p{M}\p{N}]/gu) ?? [];
	let result = "";
	for (const part of parts) {
		if (/^\p{N}$/u.test(part)) result += Math.floor(random() * 10);
		else if (/^[\p{L}\p{M}]/u.test(part)) {
			let made = word(part);
			// Palavra curta pode, por acaso, sair igual à original.
			for (let i = 0; i < 4 && made.toLowerCase() === part.toLowerCase(); i++) made = word(part);
			if (data.final && !cipher) made = made.replace(/.$/u, (last) => (Array.from(made).length > 1 ? data.final[last] ?? last : last));
			if (data.cased && part[0] !== part[0].toLowerCase()) {
				const all = part.length > 1 && part === part.toUpperCase();
				made = all ? made.toUpperCase() : made.charAt(0).toUpperCase() + made.slice(1);
			}
			result += made;
		} else if (part === " " && data.noSpaces) continue;
		else result += data.punctuation?.[part] ?? part;
	}
	return result;
}

const WORDS = {
	alphabet(latin, data, { vowels, consonants }, pick) {
		return Array.from(latin, (char) => pick(isVowel(char) ? vowels : consonants)).join("");
	},

	abjad(latin, data, { vowels, consonants }, pick) {
		let result = "";
		let previous = "";
		Array.from(latin).forEach((char, index) => {
			// Vogais curtas não se escrevem: só algumas aparecem.
			if (isVowel(char) && index > 0 && pick([true, true, false])) return;
			let letter = pick(isVowel(char) ? vowels : consonants);
			if (letter === previous) letter = pick(consonants);
			previous = letter;
			result += letter;
		});
		return result || pick(consonants);
	},

	abugida(latin, data, { consonants }, pick) {
		let result = "";
		let open = false; // a última consoante ainda pode receber vogal
		Array.from(latin).forEach((char, index) => {
			if (!isVowel(char)) {
				result += pick(consonants);
				open = true;
			} else if (index === 0) result += pick(list(data.initial));
			else if (open) {
				result += pick(data.vowels);
				open = false;
			}
		});
		return result;
	},

	syllabic(latin, data, pools, pick) {
		const count = Math.max(1, Math.round(latin.length / data.ratio));
		const chars = list(data.chars);
		const result = [];
		for (let i = 0; i < count; i++) {
			// Japonês: a palavra começa em kanji e termina em hiragana.
			const isHead = data.head && count > 1 && (i === 0 || (i === 1 && count > 3));
			result.push(pick(isHead ? list(data.head) : chars));
		}
		return result.join(data.joiner ?? "") + (data.joiner ?? "");
	}
};

/** Tabela fixa letra => símbolo, sem repetir símbolo. Permite que os jogadores decifrem. */
function getCipher(script, { vowels, consonants }, seed) {
	const data = SCRIPTS[script];
	const random = seededRandom(hashString(`cipher|${seed}`));
	const shuffle = (pool) => {
		const items = [...pool];
		for (let i = items.length - 1; i > 0; i--) {
			const j = Math.floor(random() * (i + 1));
			[items[i], items[j]] = [items[j], items[i]];
		}
		return items;
	};
	const alphabet = Array.from("abcdefghijklmnopqrstuvwxyz");
	if (script === "latin") {
		// Mesmas letras em outra ordem: vogal continua vogal, para dar para pronunciar.
		const groups = [alphabet.filter(isVowel), alphabet.filter((char) => !isVowel(char))];
		return Object.fromEntries(groups.flatMap((group) => {
			const other = shuffle(group);
			return group.map((char, i) => [char, other[i]]);
		}));
	}
	const basic = list(data.type === "syllabic" ? data.chars : [...consonants, ...(data.type === "abugida" ? list(data.initial) : vowels)]);
	// Alguns idiomas têm menos de 26 letras: completa com as outras da mesma escrita.
	const letters = [...new Set([...basic, ...list(data.head)])];
	const others = [...list(data.type === "abugida" ? "" : data.vowels), ...list(data.consonants), ...Object.values(data.final ?? {})];
	for (const other of others) if (letters.length < alphabet.length && !letters.includes(other)) letters.push(other);
	const unique = shuffle(letters);
	return Object.fromEntries(alphabet.map((char, i) => [char, unique[i % unique.length]]));
}
