import { ACTOR_FLAG, MODULE_ID, sampleText } from "../constants.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Marca os idiomas de um personagem. Serve para qualquer sistema, mesmo sem campo de idiomas na ficha. */
export class ActorLanguagesConfig extends HandlebarsApplicationMixin(ApplicationV2) {
	constructor({ actor, onSave, ...options }) {
		super({ id: `arkhron-actor-languages-${actor.uuid?.replaceAll(".", "-") ?? actor.id}`, ...options });
		this.actor = actor;
		this.onSave = onSave;
	}

	static DEFAULT_OPTIONS = {
		tag: "form",
		classes: ["arkhron-languages-config", "arkhron-actor-languages"],
		window: { title: "ARKHRON_LANG.Actor.button", icon: "fa-solid fa-language", resizable: true },
		position: { width: 460, height: 620 },
		form: { handler: ActorLanguagesConfig.#onSubmit, closeOnSubmit: true }
	};

	static PARTS = {
		form: { template: `modules/${MODULE_ID}/templates/actor-languages.hbs`, scrollable: [".arkh-actor-list"] }
	};

	get title() {
		return `${game.i18n.localize("ARKHRON_LANG.Actor.button")}: ${this.actor.name}`;
	}

	async _prepareContext() {
		const core = game.arkhronLanguages;
		const marked = new Set(core.getMarkedLanguages(this.actor));
		const [sheet] = core.provider.getUserLanguages(this.actor);
		const languages = Object.keys(core.provider.languages).map((key) => ({
			key,
			label: core.provider.getLabel(key),
			style: core._getFontStyle(key, { size: false }),
			sample: core.getSample(key),
			script: !!core.provider.fonts[core.provider.getLanguageFont(key)]?.script,
			// O que já está na ficha aparece marcado e só pode ser mudado lá.
			fromSheet: sheet.has(key),
			checked: marked.has(key) || sheet.has(key)
		}));
		languages.sort((a, b) => Number(b.checked) - Number(a.checked) || a.label.localeCompare(b.label, game.i18n.lang));
		return {
			languages,
			hint: core.everyoneSpeaksDefault
				? game.i18n.format("ARKHRON_LANG.Actor.hintDefault", { language: core.provider.getLabel(core.defaultLanguage) })
				: game.i18n.localize("ARKHRON_LANG.Actor.hint")
		};
	}

	_onRender(context, options) {
		super._onRender?.(context, options);
		const search = this.element.querySelector("[type=search]");
		search.addEventListener("input", () => {
			const query = sampleText(search.value);
			for (const row of this.element.querySelectorAll(".arkh-actor-row")) {
				row.hidden = !sampleText(row.querySelector(".arkh-lang-name").textContent).includes(query);
			}
		});
		search.addEventListener("keydown", (event) => {
			if (event.key === "Enter") event.preventDefault();
		});
	}

	static async #onSubmit(event, form) {
		const chosen = [...form.querySelectorAll("[data-lang]:checked:not(:disabled)")].map((input) => input.dataset.lang);
		// Idiomas do outro conjunto (fantásticos ou reais) ficam guardados, para não se perderem na troca.
		const { languages } = game.arkhronLanguages.provider;
		const stored = this.actor.flags?.[MODULE_ID]?.[ACTOR_FLAG];
		const others = (Array.isArray(stored) ? stored : []).filter((key) => !(key in languages));
		await this.actor.setFlag(MODULE_ID, ACTOR_FLAG, [...others, ...chosen]);
		this.onSave?.();
	}
}
