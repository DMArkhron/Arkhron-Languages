/**
 * Embaralhamento. Sem dependência do Foundry, para poder ser testado sozinho.
 * Cada letra vira uma letra ou número ALEATÓRIO; a fonte do idioma transforma essa letra em runa.
 * Por isso trocar a fonte no inspetor do navegador não revela o texto.
 */

/** Resumo numérico de um texto (FNV-1a), usado como semente do sorteio. */
export function hashString(text) {
	let hash = 2166136261;
	for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
	return hash >>> 0;
}

/** Sorteio repetível: a mesma semente gera sempre a mesma sequência (mulberry32). */
export function seededRandom(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), a | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const LETTERS = "abcdefghijklmnopqrstuvwxyz";

/**
 * Embaralha texto puro (sem HTML).
 * @param {string} text
 * @param {object} options
 * @param {string} options.seed             semente (idioma, ou id da mensagem no modo "unique")
 * @param {boolean} [options.alphabeticOnly] usa só letras
 * @param {boolean} [options.logographical]  corta o texto pela metade
 * @param {boolean} [options.keepPunctuation] mantém vírgulas, pontos etc.
 */
export function scrambleText(text, { seed, alphabeticOnly = false, logographical = false, keepPunctuation = false }) {
	const random = seededRandom(hashString(`${text}|${seed}`));
	const characters = alphabeticOnly ? LETTERS : `${LETTERS}0123456789`;
	let points = Array.from(text);
	if (logographical && points.length > 1) points = points.slice(0, Math.ceil(points.length / 2));
	const pattern = keepPunctuation ? /[\p{L}\p{N}]/u : /\S/u;
	return points.map((char) => {
		if (!pattern.test(char)) return char;
		const picked = characters[Math.floor(random() * characters.length)];
		return random() < 0.5 ? picked.toUpperCase() : picked;
	}).join("");
}

/** Atributos que poderiam entregar o texto original ao passar o mouse ou inspecionar. */
const LEAKY = ["title", "alt", "aria-label", "data-tooltip", "data-tooltip-text", "data-tooltip-html", "data-link", "data-uuid", "data-id", "href"];

/**
 * Embaralha HTML mexendo só nos textos, sem quebrar tags nem entidades (&amp;).
 * @param {string} html
 * @param {(text: string) => string} transform
 * @param {boolean} [hideDetails] remove atributos que revelam o conteúdo
 */
export function transformHTML(html, transform, hideDetails = true) {
	const template = document.createElement("template");
	template.innerHTML = html;
	const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
	const nodes = [];
	while (walker.nextNode()) nodes.push(walker.currentNode);
	for (const node of nodes) {
		if (node.data.trim()) node.data = transform(node.data);
	}
	if (hideDetails) {
		for (const element of template.content.querySelectorAll("*")) {
			for (const name of LEAKY) element.removeAttribute(name);
		}
	}
	return template.innerHTML;
}
