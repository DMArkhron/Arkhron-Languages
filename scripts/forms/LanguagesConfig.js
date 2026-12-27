import { MODULE_ID, RNG_MODES, escapeHTML, getSetting, sampleText, setSetting, slugify } from "../constants.js";
import { TABS } from "../settings.js";
import { FONTS, WORLD_FONTS } from "../Fonts.js";
import { ActorLanguagesConfig } from "./ActorLanguages.js";
import { SCRIPTS } from "../world/scripts.js";
import { getInterfaceLanguage } from "./ChooseSet.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const ICONS = {
	languages: "fa-solid fa-globe",
	actors: "fa-solid fa-users",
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
			arkhSet: ArkhronLanguagesConfig.#onSet,
			arkhActor: ArkhronLanguagesConfig.#onActor,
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
		const { fonts } = this.#provider;
		const fontNames = Object.keys(fonts).sort((a, b) => a.localeCompare(b));
		const row = (key, { label, font, rng, custom }, set) => ({
			key, label, font, rng, set, custom: !!custom,
			field: `${custom ? "custom" : set === "world" ? "world" : "languages"}.${key}`,
			standard: this.#provider.getStandardFont(key, set)
		});
		const { omniglot, comprehendLanguages, truespeech } = game.arkhronLanguages;
		const list = (set) => Object.entries(this.#provider.buildLanguages(set).languages)
			.filter(([key]) => ![omniglot, comprehendLanguages, truespeech].includes(key))
			.sort(([, a], [, b]) => a.label.localeCompare(b.label, game.i18n.lang));
		const [fantasy, world] = [list("fantasy"), list("world")];
		const set = getSetting("languageSet");
		const allFonts = fontNames.map((name, index) => ({ name, index, ...fonts[name] }));

		return {
			set,
			sets: ["fantasy", "world"].map((id) => ({ id, label: `ARKHRON_LANG.Choose.${id}`, active: id === set })),
			actors: game.actors.contents
				.sort((a, b) => Number(b.hasPlayerOwner) - Number(a.hasPlayerOwner) || a.name.localeCompare(b.name, game.i18n.lang))
				.map((actor) => ({ id: actor.id, name: actor.name, languages: listActorLanguages(actor) })),
			customHint: this.#provider.customHint,
			tabs: Object.keys(TABS).map((id) => ({ id, icon: ICONS[id], label: `ARKHRON_LANG.Config.tabs.${id}`, active: id === this.#tab })),
			active: Object.fromEntries(Object.keys(TABS).map((id) => [id, id === this.#tab])),
			settings: Object.fromEntries(Object.entries(TABS).map(([id, keys]) => [id, keys.map(prepareSetting).filter(Boolean)])),
			system: fantasy.filter(([, data]) => !data.custom).map(([key, data]) => row(key, data, "fantasy")),
			world: world.filter(([, data]) => !data.custom).map(([key, data]) => row(key, data, "world")),
			custom: fantasy.filter(([, data]) => data.custom).map(([key, data]) => row(key, data)),
			blank: row("__ID__", { label: "", font: this.#provider.defaultFont, rng: "default", custom: true }),
			fontGroups: [
				{ id: "fantasy", label: "ARKHRON_LANG.Config.groupFantasy", fonts: allFonts.filter(({ script }) => !script) },
				{ id: "world", label: "ARKHRON_LANG.Config.groupWorld", fonts: allFonts.filter(({ script }) => script) }
			],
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
		this.#select(this.#getExample());
		this.#updateUsed();
		this.#updatePreviews();
	}

	/* ---------- Desenho ---------- */

	get #rows() {
		return [...this.element.querySelectorAll("[data-row]")];
	}

	/** Conjunto escolhido na janela, mesmo antes de salvar. */
	get #set() {
		return this.element.querySelector(".arkh-config").dataset.set;
	}

	/** Linhas do conjunto aberto: os idiomas próprios valem nos dois. */
	get #visibleRows() {
		return this.#rows.filter((row) => !row.dataset.set || row.dataset.set === this.#set);
	}

	/** Idioma usado nos exemplos. */
	#getExample() {
		const rows = this.#visibleRows;
		const wanted = this.#set === "world" ? "japanese" : "draconic";
		return rows.find((row) => row.dataset.key === wanted) ?? rows[0] ?? null;
	}

	#field(row, name) {
		return row.querySelector(`[data-field=${name}]`);
	}

	#font(name) {
		return this.#provider.fonts[name] ?? this.#provider.fonts[this.#provider.defaultFont];
	}

	/** Escreve uma amostra. O tamanho segue o de cada alfabeto, para todos ficarem com altura parecida. */
	#paint(container, name, text, scale = 1, lang = "") {
		const font = this.#font(name);
		const sample = container.querySelector(".arkh-sample");
		sample.style.fontFamily = familyOf(font);
		// Letras de verdade ocupam menos altura que as runas.
		sample.style.fontSize = `${(Number(font.fontSize) || 100) * (font.script ? 0.16 : 0.11) * scale}px`;
		sample.textContent = game.arkhronLanguages.getSample(lang, name, text);
	}

	#paintRow(row) {
		const label = this.#field(row, "label")?.value ?? row.querySelector(".arkh-lang-name").textContent;
		const font = this.#field(row, "font").value;
		const mode = this.#field(row, "rng").value;
		const shown = label || game.i18n.localize("ARKHRON_LANG.Config.unnamed");
		row.querySelector(".arkh-lang-name").textContent = shown;
		row.querySelector(".arkh-lang-meta").textContent = mode === "default" ? font : `${font}, ${game.i18n.localize(RNG_MODES[mode]).toLowerCase()}`;
		this.#paint(row, font, shown, 1, row.dataset.key);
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
		stage.style.fontFamily = familyOf(data);
		stage.style.fontSize = `${Math.min((Number(data.fontSize) || 100) * (data.script ? 0.28 : 0.17), 60)}px`;
		stage.dir = SCRIPTS[data.script]?.dir ?? "ltr";
		stage.textContent = game.arkhronLanguages.previewText(detail.querySelector("[data-phrase]").value, data, mode, row.dataset.key);
		detail.querySelector("[data-script-note]").hidden = !data.script;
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
		for (const row of this.#visibleRows) (used[this.#field(row, "font").value] ??= []).push(row.querySelector(".arkh-lang-name").textContent);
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
		const lang = this.#getExample();
		const font = this.#font(lang ? this.#field(lang, "font").value : "");
		const runes = game.arkhronLanguages.previewText(phrase, font, "default", lang?.dataset.key);
		const dir = SCRIPTS[font.script]?.dir ?? "ltr";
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
			runesEl.dir = dir;
			runesEl.style.fontFamily = familyOf(font);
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
		journal.dir = dir;
		journal.style.fontFamily = familyOf(font);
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
			const script = this.#font(row.dataset.fontRow).script;
			row.querySelector(".arkh-sample").style.fontSize = `${target.value * (script ? 0.16 : 0.11) * 1.4}px`;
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

	/** Troca entre idiomas fantásticos e reais. Só vale depois de salvar. */
	static #onSet(event, target) {
		const set = target.dataset.setId;
		if (set === this.#set) return;
		const root = this.element.querySelector(".arkh-config");
		root.dataset.set = set;
		root.classList.toggle("switched", set !== getSetting("languageSet"));
		root.querySelector("[name='settings.languageSet']").value = set;
		for (const button of root.querySelectorAll("[data-set-id]")) button.setAttribute("aria-pressed", String(button.dataset.setId === set));
		// Sem idioma padrão, a campanha no planeta Terra começa no idioma da interface do Mestre.
		const standard = root.querySelector("[name='settings.defaultLanguage']");
		if (set === "world" && !standard.value) standard.value = getInterfaceLanguage();
		else if (set === "fantasy" && !getSetting("defaultLanguage") && standard.value === getInterfaceLanguage()) standard.value = "";
		this.#select(this.#getExample());
		this.#updateUsed();
		this.#updatePreviews();
		this.#setDirty();
	}

	static #onActor(event, target) {
		const row = target.closest(".arkh-actor-line");
		const actor = game.actors.get(row.dataset.actorId);
		if (!actor) return;
		const onSave = () => {
			row.querySelector("[data-actor-languages]").textContent = listActorLanguages(actor);
		};
		new ActorLanguagesConfig({ actor, onSave }).render({ force: true });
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
		await setSetting("WorldLanguages", {});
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
		const set = data.settings?.languageSet ?? getSetting("languageSet");
		const reserved = new Set(Object.entries(this.#provider.buildLanguages(set).languages).filter(([, l]) => !l.custom).map(([key]) => key));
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

		// Guarda só o que difere do padrão: atualizações futuras do módulo continuam valendo.
		const collect = (rows = {}, setting, id) => {
			const result = Object.fromEntries(Object.entries(getSetting(setting) ?? {}).filter(([key]) => !(key in rows)));
			for (const [key, { font, rng }] of Object.entries(rows)) {
				if (font !== this.#provider.getStandardFont(key, id) || rng !== "default") result[key] = { font, rng };
			}
			return result;
		};
		const languages = collect(data.languages, "Languages", "fantasy");
		const worldLanguages = collect(data.world, "WorldLanguages", "world");

		const fonts = {};
		for (const { name, fontSize, alphabeticOnly, logographical } of Object.values(data.fonts ?? {})) {
			const base = FONTS[name] ?? WORLD_FONTS[name] ?? { fontSize: 100 };
			const next = {
				fontSize: Math.min(Math.max(Number(fontSize) || base.fontSize, 50), 400),
				alphabeticOnly: !!alphabeticOnly,
				logographical: !!logographical
			};
			const same = next.fontSize === base.fontSize && next.alphabeticOnly === !!base.alphabeticOnly && next.logographical === !!base.logographical;
			if (!same) fonts[name] = next;
		}

		const updates = { Languages: languages, WorldLanguages: worldLanguages, Fonts: fonts, customLanguageList: custom, ...(data.settings ?? {}) };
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

/** Família de fonte de um alfabeto. O latino usa a letra da própria janela. */
function familyOf({ fontFamily }) {
	return fontFamily === "inherit" ? "" : `"${fontFamily}"`;
}

/** Idiomas de um ator, por extenso, para a aba Personagens. */
function listActorLanguages(actor) {
	const core = game.arkhronLanguages;
	const names = [...core.getActorLanguages(actor)[0]].map((key) => core.provider.getLabel(key)).sort((a, b) => a.localeCompare(b, game.i18n.lang));
	return names.join(", ") || game.i18n.localize("ARKHRON_LANG.Actor.none");
}

function getBaseLabel() {
	const { provider } = game.arkhronLanguages;
	return provider.getLabel(provider.isWorld ? "english" : provider.baseLanguage);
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
			? getBaseLabel()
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
