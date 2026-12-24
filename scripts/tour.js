import { FLAG, MODULE_ID, TITLE, getSetting } from "./constants.js";

const step = (id, data = {}) => ({
	id,
	title: `ARKHRON_LANG.Tour.${id}.title`,
	content: `ARKHRON_LANG.Tour.${id}.content`,
	...data
});

/** Tour guiado (Configurações > Tours), versão resumida do tour do Polyglot. */
export function registerTours() {
	try {
		class LanguagesTour extends foundry.nue.Tour {
			async _preStep() {
				await super._preStep();
				if (this.currentStep.id === "picker") ui.sidebar.changeTab?.("chat", "primary");
				if (this.currentStep.id === "message") {
					// Sussurro para si mesmo: os jogadores não recebem a mensagem de exemplo.
					await ChatMessage.create({
						content: game.i18n.localize("ARKHRON_LANG.Tour.sample"),
						whisper: [game.user.id],
						flags: { [MODULE_ID]: { [FLAG]: game.arkhronLanguages.provider.languages.draconic ? "draconic" : Object.keys(game.arkhronLanguages.provider.languages)[0] } }
					});
				}
			}
		}
		const last = ".chat-log .message:last-of-type";
		game.tours.register(MODULE_ID, "intro", new LanguagesTour({
			title: "ARKHRON_LANG.Tour.title",
			description: "ARKHRON_LANG.Tour.desc",
			restricted: true,
			display: getSetting("enableChatFeatures"),
			canBeResumed: false,
			steps: [
				step("start"),
				step("picker", { selector: ".arkh-picker" }),
				step("dots", { selector: ".arkh-picker" }),
				step("toggle", { selector: ".arkh-picker" }),
				step("message", { selector: last }),
				step("globe", { selector: `${last} .arkh-globe` }),
				step("end")
			]
		}));
	} catch (err) {
		console.warn(`${TITLE} | O tour não pôde ser registrado.`, err);
	}
}
