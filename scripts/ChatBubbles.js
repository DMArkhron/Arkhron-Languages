import { TITLE } from "./constants.js";

/**
 * Balões de fala sobre os tokens. O texto do balão é trocado antes de o Foundry desenhá-lo.
 * O método é envolvido na própria classe, o que funciona igual na V13 e na V14.
 */
export function registerChatBubbles(core) {
	const cls = CONFIG.Canvas?.chatBubblesClass;
	if (!cls?.prototype?.say) return;
	const say = cls.prototype.say;
	cls.prototype.say = async function (token, message, options = {}) {
		try {
			const { lang, salt } = findLanguage(core, message, options);
			if (lang && core.shouldScramble(lang)) {
				// A fonte vai no próprio texto: dois balões ao mesmo tempo podem usar alfabetos diferentes.
				const style = core._getFontStyle(lang, { size: false }).replaceAll("\"", "'");
				message = `<span class="arkh-bubble" dir="${core.getDirection(lang)}" style="${style}">${core.scrambleHTML(message, salt, lang)}</span>`;
			}
		} catch (err) {
			console.error(`${TITLE} | Falha ao embaralhar o balão de fala.`, err);
		}
		return say.call(this, token, message, options);
	};
}

function findLanguage(core, message, options) {
	if (options.language) {
		return { lang: core.provider.findLanguage(options.language), salt: foundry.utils.randomID() };
	}
	const { IC } = CONST.CHAT_MESSAGE_STYLES;
	const found = game.messages.contents.slice(-10).reverse().find((m) => m.content === message && m.style === IC);
	return found ? { lang: core.getMessageLanguage(found), salt: found.id } : { lang: "", salt: "" };
}
