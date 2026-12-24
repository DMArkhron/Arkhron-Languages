import { MODULE_ID, RNG_MODES, escapeHTML, getSetting, sampleText, setSetting, slugify } from "../constants.js";
import { TABS } from "../settings.js";
import { FONTS } from "../Fonts.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const ICONS = {
	languages: "fa-solid fa-globe",
	alphabets: "fa-solid fa-font",
	rules: "fa-solid fa-wand-magic-sparkles",
	chat: "fa-solid fa-comments",
	journal: "fa-solid fa-book-open"
};

/** Janela única de configuração. Reúne as três janelas do Polyglot (geral, fontes e idiomas). */
export class ArkhronLanguagesConfig extends HandlebarsApplicationMixin(ApplicationV2) {
	static DEFAULT_OPTIONS = {
		id: "arkhron-languages-config",
		tag: "form",
		classes: ["arkhron-languages-config", "standard-form"],
		window: { title: "ARKHRON_LANG.Config.title", icon: "fa-solid fa-language", resizable: true },
		position: { width: 960, height: 720 },
		form: { handler: ArkhronLanguagesConfig.#onSubmit, closeOnSubmit: true },
		actions: {
			arkhTab: ArkhronLanguagesConfig.#onTab,
			arkhAdd: ArkhronLanguagesConfig.#onAdd,
			arkhRemove: ArkhronLanguagesConfig.#onRemove,
			arkhSelect: ArkhronLanguagesConfig.#onSelect,
			arkhMode: ArkhronLanguagesConfig.#onMode,
			arkhFont: ArkhronLanguagesConfig.#onFont,
			arkhStandard: ArkhronLanguagesConfig.#onStandard,
			arkhReset: ArkhronLanguagesConfig.#onReset
		}
	};

	static PARTS = {
		form: { template: `modules/${MODULE_ID}/templates/settings.hbs`, scrollable: [".arkh-tab", ".arkh-side-list", ".arkh-detail"] }
	};

	#tab = "languages";

	#counter = 0;

	get #provider() {
		return game.arkhronLanguages.provider;
	}

	async _prepareContext() {
		const { languages, fonts, getLabel } = this.#provider;
		const fontNames = Object.keys(fonts).sort((a, b) => a.localeCompare(b));
		const row = (key, { label, font, rng, custom }) => ({ key, label, font, rng, custom: !!custom, standard: this.#provider.getStandardFont(key) });
		const { omniglot, comprehendLanguages, truespeech } = game.arkhronLanguages;
		const sorted = Object.entries(languages)
			.filter(([key]) => ![omniglot, comprehendLanguages, truespeech].includes(key))
			.map(([key, data]) => [key, { ...data, label: getLabel.call(this.#provider, key) }])
			.sort(([, a], [, b]) => a.label.localeCompare(b.label, game.i18n.lang));

		return {
			customHint: this.#provider.customHint,
			tabs: Object.keys(TABS).map((id) => ({ id, icon: ICONS[id], label: `ARKHRON_LANG.Config.tabs.${id}`, active: id === this.#tab })),
			active: Object.fromEntries(Object.keys(TABS).map((id) => [id, id === this.#tab])),
			settings: Object.fromEntries(Object.entries(TABS).map(([id, keys]) => [id, keys.map(prepareSetting).filter(Boolean)])),
			system: sorted.filter(([, data]) => !data.custom).map(([key, data]) => row(key, data)),
			custom: sorted.filter(([, data]) => data.custom).map(([key, data]) => row(key, data)),
			blank: row("__ID__", { label: "", font: this.#provider.defaultFont, rng: "default", custom: true }),
			fonts: fontNames.map((name) => ({ name, ...fonts[name] })),
			modes: Object.entries(RNG_MODES).map(([value, label]) => ({ value, label, hint: `ARKHRON_LANG.Config.modeHint.${value}` })),
			viewers: ["knows", "unknown", "gm"].map((id) => ({ id, label: `ARKHRON_LANG.Config.viewers.${id}` }))
		};
	}

	/** Linha do idioma aberto no painel da direita. */
	#row = null;

	_onRender(context, options) {
		super._onRender?.(context, options);
		const root = this.element.querySelector(".arkh-config");
		root.addEventListener("input", (event) => this.#onInput(event));
		root.addEventListener("change", (event) => this.#onInput(event));
		// Enter em um campo de texto salvaria e fecharia a janela sem querer.
		root.addEventListener("keydown", (event) => {
			if (event.key === "Enter" && event.target.matches("input:not([type=checkbox])")) event.preventDefault();
		});
		for (const button of root.querySelectorAll("[data-font]")) this.#paint(button, button.dataset.font, "abcdefg");
		for (const row of root.querySelectorAll(".arkh-font")) this.#paint(row, row.dataset.fontRow, "abcdefghijklmnop", 1.4);
		for (const row of this.#rows) this.#paintRow(row);
		this.#select(this.#rows.find((row) => row.dataset.key === "draconic") ?? this.#rows[0] ?? null);
		this.#updateUsed();
		this.#updatePreviews();
	}

	/* ---------- Desenho ---------- */

	get #rows() {
		return [...this.element.querySelectorAll("[data-row]")];
	}

	#field(row, name) {
		return row.querySelector(`[data-field=${name}]`);
	}

	#font(name) {
		return this.#provider.fonts[name] ?? this.#provider.fonts[this.#provider.defaultFont];
	}

	/** Escreve uma amostra. O tamanho segue o de cada alfabeto, para todos ficarem com altura parecida. */
	#paint(container, name, text, scale = 1) {
		const font = this.#font(name);
		const sample = container.querySelector(".arkh-sample");
		sample.style.fontFamily = `"${font.fontFamily}"`;
		sample.style.fontSize = `${(Number(font.fontSize) || 100) * 0.11 * scale}px`;
		sample.textContent = sampleText(text, font);
	}

	#paintRow(row) {
		const label = this.#field(row, "label")?.value ?? row.querySelector(".arkh-lang-name").textContent;
		const font = this.#field(row, "font").value;
		const mode = this.#field(row, "rng").value;
		const shown = label || game.i18n.localize("ARKHRON_LANG.Config.unnamed");
		row.querySelector(".arkh-lang-name").textContent = shown;
		row.querySelector(".arkh-lang-meta").textContent = mode === "default" ? font : `${font}, ${game.i18n.localize(RNG_MODES[mode]).toLowerCase()}`;
		this.#paint(row, font, shown);
	}

	#select(row) {
		this.#row = row;
		for (const other of this.#rows) {
			other.classList.toggle("selected", other === row);
			other.querySelector("button").setAttribute("aria-pressed", String(other === row));
		}
		const detail = this.element.querySelector("[data-detail]");
		detail.classList.toggle("empty", !row);
		detail.scrollTop = 0;
		if (row) this.#updateDetail();
	}

	#updateDetail() {
		const row = this.#row;
		const detail = this.element.querySelector("[data-detail]");
		const custom = this.#field(row, "label");
		const font = this.#field(row, "font").value;
		const mode = this.#field(row, "rng").value;
		detail.classList.toggle("custom", !!custom);
		detail.querySelector("[data-title]").textContent = row.querySelector(".arkh-lang-name").textContent;
		const name = detail.querySelector("[data-name]");
		if (custom && name.value !== custom.value) name.value = custom.value;
		for (const button of detail.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
		for (const button of detail.querySelectorAll("[data-font]")) button.setAttribute("aria-pressed", String(button.dataset.font === font));
		detail.querySelector("[data-action=arkhStandard]").disabled = font === row.dataset.standard && mode === "default";
		const stage = detail.querySelector("[data-stage]");
		const data = this.#font(font);
		stage.style.fontFamily = `"${data.fontFamily}"`;
		stage.style.fontSize = `${Math.min((Number(data.fontSize) || 100) * 0.17, 60)}px`;
		stage.textContent = game.arkhronLanguages.previewText(detail.querySelector("[data-phrase]").value, data, mode);
	}

	/** Altera o idioma aberto e redesenha só o que depende dele. */
	#change(field, value) {
		if (!this.#row) return;
		this.#field(this.#row, field).value = value;
		this.#paintRow(this.#row);
		this.#updateDetail();
		this.#updateUsed();
		this.#setDirty();
	}

	/** Em Alfabetos, mostra quais idiomas usam cada um. */
	#updateUsed() {
		const used = {};
		for (const row of this.#rows) (used[this.#field(row, "font").value] ??= []).push(row.querySelector(".arkh-lang-name").textContent);
		for (const row of this.element.querySelectorAll(".arkh-font")) {
			row.querySelector("[data-used]").textContent = (used[row.dataset.fontRow] ?? []).join(", ");
		}
	}

	/** Exemplos ao vivo das abas Chat e Diários. */
	#updatePreviews() {
		const value = (key) => {
			const input = this.element.querySelector(`[name="settings.${key}"]`);
			return input?.type === "checkbox" ? input.checked : input?.value;
		};
		const phrase = game.i18n.localize("ARKHRON_LANG.Config.phrase");
		const lang = this.#rows.find((row) => row.dataset.key === "draconic") ?? this.#rows[0];
		const font = this.#font(lang ? this.#field(lang, "font").value : "");
		const runes = game.arkhronLanguages.previewText(phrase, font, "default");
		const both = value("displayTranslated");
		const hidden = value("hideTranslation");
		const scrambleGM = value("runifyGM");
		const states = {
			knows: { runes: both, text: true, globe: hidden ? "" : "known" },
			unknown: { runes: true, text: false, globe: "" },
			gm: scrambleGM ? { runes: true, text: false, globe: "unknown" } : { runes: both, text: true, globe: "known" }
		};
		this.element.querySelector(".arkh-previews").classList.toggle("off", !value("enableChatFeatures"));
		for (const [id, state] of Object.entries(states)) {
			const card = this.element.querySelector(`[data-viewer=${id}] .arkh-card`);
			const runesEl = card.querySelector("[data-runes]");
			runesEl.hidden = !state.runes;
			runesEl.textContent = runes;
			runesEl.style.fontFamily = `"${font.fontFamily}"`;
			runesEl.style.fontSize = `${font.fontSize}%`;
			const text = card.querySelector("[data-text]");
			text.hidden = !state.text;
			text.classList.toggle("line", state.runes);
			text.querySelector("em").textContent = state.runes && state.globe && lang
				? game.i18n.format("ARKHRON_LANG.Chat.TranslatedFrom", { language: lang.querySelector(".arkh-lang-name").textContent }) : "";
			card.querySelector("i").className = `fa-solid fa-globe arkh-globe ${state.globe || "none"}`;
		}
		const journal = this.element.querySelector("[data-journal-runes]");
		journal.textContent = runes;
		journal.style.fontFamily = `"${font.fontFamily}"`;
		journal.style.fontSize = value("IgnoreJournalFontSize") ? "" : `${font.fontSize}%`;
		const mark = `color-mix(in srgb, ${value("JournalHighlightColor")} ${Number(value("JournalHighlight")) || 0}%, transparent)`;
		for (const el of this.element.querySelectorAll(".arkh-mark")) el.style.backgroundColor = mark;
	}

	#setDirty() {
		this.element.querySelector(".arkh-config").classList.add("dirty");
	}

	#onInput({ type, target }) {
		if (target.matches("[data-filter]")) {
			const query = sampleText(target.value);
			for (const el of target.closest("section").querySelectorAll(target.dataset.filter)) {
				const text = el.querySelector(".arkh-lang-name, strong").textContent;
				el.hidden = !sampleText(text).includes(query);
			}
			return;
		}
		if (target.matches("[data-phrase]")) {
			if (this.#row) this.#updateDetail();
			return;
		}
		if (target.matches("[data-name]")) {
			if (type === "input") this.#change("label", target.value);
			return;
		}
		if (target.matches("[data-size]")) {
			const row = target.closest(".arkh-font");
			row.querySelector("output").textContent = `${target.value}%`;
			row.querySelector(".arkh-sample").style.fontSize = `${target.value * 0.11 * 1.4}px`;
		}
		this.#updatePreviews();
		this.#setDirty();
	}

	/* ---------- Ações ---------- */

	static #onTab(event, target) {
		this.#tab = target.dataset.tabId;
		for (const el of this.element.querySelectorAll("[data-tab-id]")) el.classList.toggle("active", el.dataset.tabId === this.#tab);
		this.#updatePreviews();
	}

	static #onSelect(event, target) {
		this.#select(target.closest("[data-row]"));
	}

	static #onMode(event, target) {
		this.#change("rng", target.dataset.mode);
	}

	static #onFont(event, target) {
		this.#change("font", target.dataset.font);
	}

	static #onStandard() {
		this.#change("rng", "default");
		this.#change("font", this.#row.dataset.standard);
	}

	static #onAdd() {
		const search = this.element.querySelector(".arkh-side [data-filter]");
		search.value = "";
		for (const row of this.#rows) row.hidden = false;
		const html = this.element.querySelector("template[data-blank]").innerHTML.replaceAll("__ID__", `new${++this.#counter}`);
		const body = this.element.querySelector("[data-custom]");
		body.insertAdjacentHTML("beforeend", html);
		const row = body.lastElementChild;
		this.#paintRow(row);
		this.#select(row);
		row.scrollIntoView({ block: "nearest" });
		this.element.querySelector("[data-name]").focus();
		this.#setDirty();
	}

	static #onRemove() {
		const rows = this.#rows;
		const index = rows.indexOf(this.#row);
		this.#row.remove();
		this.#select(rows[index + 1] ?? rows[index - 1] ?? null);
		this.#updateUsed();
		this.#setDirty();
	}

	static async #onReset() {
		const confirmed = await foundry.applications.api.DialogV2.confirm({
			window: { title: "ARKHRON_LANG.Config.reset" },
			content: `<p>${escapeHTML(game.i18n.localize("ARKHRON_LANG.Config.resetText"))}</p>`,
			rejectClose: false
		});
		if (!confirmed) return;
		await setSetting("Languages", {});
		await setSetting("Fonts", {});
		for (const key of Object.values(TABS).flat()) {
			const data = game.settings.settings.get(`${MODULE_ID}.${key}`);
			if (data) await setSetting(key, data.default);
		}
		await this.close();
		await promptReload();
	}

	static async #onSubmit(event, form, formData) {
		const data = foundry.utils.expandObject(formData.object);

		// Idiomas próprios. A chave antiga é mantida ao renomear, para as fichas não perderem o idioma.
		const custom = {};
		const reserved = new Set(Object.entries(this.#provider.languages).filter(([, l]) => !l.custom).map(([key]) => key));
		for (const [id, { label, font, rng }] of Object.entries(data.custom ?? {})) {
			const name = String(label ?? "").trim();
			const key = /^new\d+$/.test(id) ? slugify(name) : id;
			if (!name || !key) continue;
			if (reserved.has(key) || key in custom) {
				ui.notifications.warn(game.i18n.format("ARKHRON_LANG.Config.duplicate", { name }));
				continue;
			}
			custom[key] = { label: name, font, rng };
		}

		const languages = {};
		for (const [key, { font, rng }] of Object.entries(data.languages ?? {})) {
			// Guarda só o que difere do padrão: atualizações futuras do módulo continuam valendo.
			const standard = this.#provider.getStandardFont(key);
			if (font !== standard || rng !== "default") languages[key] = { font, rng };
		}

		const fonts = {};
		for (const { name, fontSize, alphabeticOnly, logographical } of Object.values(data.fonts ?? {})) {
			const base = FONTS[name] ?? { fontSize: 100 };
			const next = {
				fontSize: Math.min(Math.max(Number(fontSize) || base.fontSize, 50), 400),
				alphabeticOnly: !!alphabeticOnly,
				logographical: !!logographical
			};
			const same = next.fontSize === base.fontSize && next.alphabeticOnly === !!base.alphabeticOnly && next.logographical === !!base.logographical;
			if (!same) fonts[name] = next;
		}

		const updates = { Languages: languages, Fonts: fonts, customLanguageList: custom, ...(data.settings ?? {}) };
		let needsReload = false;
		for (const [key, value] of Object.entries(updates)) {
			const setting = game.settings.settings.get(`${MODULE_ID}.${key}`);
			if (value === null) continue; // campo numérico deixado em branco
			if (!setting || JSON.stringify(getSetting(key)) === JSON.stringify(value)) continue;
			await setSetting(key, value);
			needsReload ||= !!setting.requiresReload;
		}
		if (needsReload) await promptReload();
		else ui.notifications.info("ARKHRON_LANG.Config.saved", { localize: true });
	}
}

function prepareSetting(key) {
	const data = game.settings.settings.get(`${MODULE_ID}.${key}`);
	if (!data) return null;
	const value = getSetting(key);
	return {
		key,
		name: data.name,
		hint: data.hint,
		value,
		// Em branco, mostra o que vale: o idioma padrão do sistema ou "Desligado".
		placeholder: ["defaultLanguage", "specialLanguage"].includes(key)
			? game.arkhronLanguages.provider.getLabel(game.arkhronLanguages.provider.baseLanguage)
			: game.i18n.localize("ARKHRON_LANG.Config.off"),
		range: data.range,
		isColor: !!data.isColor,
		isBoolean: data.type === Boolean,
		isText: data.type === String && !data.choices && !data.isColor,
		choices: data.choices && Object.entries(data.choices).map(([id, label]) => ({ value: id, label, selected: id === value }))
	};
}

function promptReload() {
	const Config = foundry.applications.settings?.SettingsConfig ?? globalThis.SettingsConfig;
	return Config.reloadConfirm({ world: true });
}
