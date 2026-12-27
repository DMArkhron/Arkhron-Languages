/**
 * Núcleo do módulo. Adaptado de polyglot.js, do Polyglot 2.11.1
 * (c) 2022 Matheus Pereira Clemente, licença MIT. Ver LICENSE.
 */
import { registerChatBubbles } from "./ChatBubbles.js";
import { getFontDefinitions } from "./Fonts.js";
import { GenericLanguageProvider, LanguageProvider, SYSTEM_PROVIDERS } from "./providers/_module.js";
import { ACTOR_FLAG, FLAG, JOURNAL_CLASS, JOURNAL_SELECTOR, MODULE_ID, TITLE, escapeHTML, getSetting, sampleText, setSetting, slugify, swapLetters, toLatin } from "./constants.js";
import { addSetting } from "./settings.js";
import { scrambleText, transformHTML } from "./scramble.js";
import { LanguagePicker } from "./ui/LanguagePicker.js";
import { WORLD_LANGUAGES } from "./world/languages.js";
import { SCRIPTS, worldText } from "./world/scripts.js";
import { ActorLanguagesConfig } from "./forms/ActorLanguages.js";
import { askLanguageSet } from "./forms/ChooseSet.js";

export class ArkhronLanguages {
	/** Idiomas que o usuário atual fala (token selecionado + personagem). */
	knownLanguages = new Set();

	/** Idiomas que o usuário atual lê. */
	literateLanguages = new Set();

	/** @type {Record<string, LanguageProvider>} */
	providers = {};

	/** @type {LanguageProvider} */
	provider;

	/** @type {LanguagePicker} */
	picker = null;

	#refreshTimer = null;

	/** Resumo do que o usuário entende; se não mudou, o chat não precisa ser redesenhado. */
	#signature = "";

	/** Conteúdo original de cada mensagem e trecho de diário. Fica só na memória, nunca no HTML. */
	#originals = new WeakMap();

	/** Mensagens em que o Mestre clicou no globo. */
	#forced = new Set();

	/** Janelas em que o Mestre ligou a visão em runas. */
	#runes = new WeakSet();

	api = {
		LanguageProvider,
		registerModule: (id, provider) => this.#registerModule(id, provider),
		registerSystem: (provider) => this.#register(`system.${game.system.id}`, provider),
		getLanguages: () => foundry.utils.deepClone(this.provider.languages),
		getActorLanguages: (actor) => [...this.getActorLanguages(actor)[0]],
		editActorLanguages: (actor) => new ActorLanguagesConfig({ actor }).render({ force: true }),
		understands: (lang) => this.isLanguageknownOrUnderstood(lang),
		scramble: (text, lang, salt = "") => this.scrambleString(text, salt, lang),
		refresh: () => this.reload()
	};

	/* -------------------------------------------- */
	/*  Idiomas especiais                           */
	/* -------------------------------------------- */

	get defaultLanguage() {
		return this.provider.defaultLanguage;
	}

	/** Quem tem este idioma fala e entende todos. */
	get omniglot() {
		return slugify(getSetting("omniglot"));
	}

	/** Quem tem este idioma entende todos, mas não os fala. */
	get comprehendLanguages() {
		return slugify(getSetting("comprehendLanguages"));
	}

	/** Todos entendem quem fala este idioma, e quem o tem entende todos. */
	get truespeech() {
		return slugify(getSetting("truespeech"));
	}

	_isTruespeech(lang) {
		return !!lang && lang === this.truespeech;
	}

	/* -------------------------------------------- */
	/*  O que o usuário atual entende               */
	/* -------------------------------------------- */

	/** Atores que contam para o usuário: tokens selecionados e o personagem dele. */
	getUserActors() {
		const actors = new Set();
		for (const token of canvas?.tokens?.controlled ?? []) if (token.actor) actors.add(token.actor);
		if (game.user.character) actors.add(game.user.character);
		// Jogador sem personagem configurado: usa o único personagem que ele possui, se for só um.
		if (!actors.size && !game.user.isGM) {
			const owned = game.actors.filter((actor) => actor.type === "character" && actor.isOwner);
			if (owned.length === 1) actors.add(owned[0]);
		}
		return [...actors];
	}

	/** Idiomas marcados pelo botão do módulo, que existem na lista atual. */
	getMarkedLanguages(actor) {
		const marked = actor.flags?.[MODULE_ID]?.[ACTOR_FLAG];
		return (Array.isArray(marked) ? marked : []).filter((key) => key in this.provider.languages);
	}

	/** Todos falam o idioma padrão? Só vale com os idiomas reais. */
	get everyoneSpeaksDefault() {
		return this.provider.isWorld && getSetting("everyoneDefault");
	}

	/** Idiomas de um ator: os da ficha mais os marcados pelo botão do módulo. */
	getActorLanguages(actor) {
		const [spoken, written] = this.provider.getUserLanguages(actor);
		for (const lang of this.getMarkedLanguages(actor)) {
			spoken.add(lang);
			written.add(lang);
		}
		if (spoken.size && this.everyoneSpeaksDefault) {
			spoken.add(this.defaultLanguage);
			written.add(this.defaultLanguage);
		}
		return [spoken, written];
	}

	getUserLanguages(actors = this.getUserActors()) {
		const spoken = new Set();
		const written = new Set();
		for (const actor of actors) {
			try {
				const [s, w] = this.getActorLanguages(actor);
				for (const lang of s) spoken.add(lang);
				for (const lang of w) written.add(lang);
			} catch (err) {
				console.error(`${TITLE} | Falha ao ler os idiomas de "${actor.name}".`, err);
			}
		}
		return [spoken, written];
	}

	updateUserLanguages() {
		[this.knownLanguages, this.literateLanguages] = this.getUserLanguages();
		const all = () => new Set(Object.keys(this.provider.languages));
		if (!this.knownLanguages.size) {
			if (game.user.isGM) this.knownLanguages = all();
			else if (this.defaultLanguage) this.knownLanguages.add(this.defaultLanguage);
		} else if (this.omniglot && this.knownLanguages.has(this.omniglot)) {
			this.knownLanguages = all();
		}
		this.#updatePicker();
	}

	isLanguageKnown(lang) {
		return this.knownLanguages.has(lang);
	}

	/** Entende por magia ou efeito, sem necessariamente falar. */
	isLanguageUnderstood(lang) {
		if (this._isTruespeech(lang)) return true;
		return [this.omniglot, this.comprehendLanguages, this.truespeech].some((key) => key && this.knownLanguages.has(key));
	}

	isLanguageknownOrUnderstood(lang) {
		return this.isLanguageKnown(lang) || this.isLanguageUnderstood(lang);
	}

	/** O Mestre vê tudo, a menos que ligue "Embaralhar para o Mestre". */
	shouldScramble(lang) {
		if (game.user.isGM && !getSetting("runifyGM")) return false;
		return !this.isLanguageknownOrUnderstood(lang);
	}

	/** Leitura de texto escrito: fala verdadeira não vale para diários. */
	canRead(lang) {
		if (this._isTruespeech(lang)) return true;
		if (this.comprehendLanguages && this.knownLanguages.has(this.comprehendLanguages)) return true;
		return this.provider.conditions(lang);
	}

	/** Reavalia o usuário e redesenha chat e diários somente se algo mudou. */
	refresh({ force = false } = {}) {
		clearTimeout(this.#refreshTimer);
		this.#refreshForce ||= force;
		this.#refreshTimer = setTimeout(() => {
			const forced = this.#refreshForce;
			this.#refreshForce = false;
			if (this.provider.discover()) this.provider.load();
			this.updateUserLanguages();
			const signature = [...this.knownLanguages].sort().join("|");
			if (!forced && signature === this.#signature) return;
			this.#signature = signature;
			this.updateChatMessages();
			this.updateOpenSheets();
		}, 50);
	}

	#refreshForce = false;

	/** Relê configurações e idiomas (depois de salvar a janela de configuração). */
	reload() {
		this.provider.load();
		this.refresh({ force: true });
	}

	/* -------------------------------------------- */
	/*  Seletor de idioma                           */
	/* -------------------------------------------- */

	#updatePicker() {
		if (!this.picker) return;
		const special = new Set([this.omniglot, this.comprehendLanguages].filter((key) => key && !this._isTruespeech(key)));
		const isGM = game.user.isGM;
		const speakers = isGM ? this.#getSpeakers() : new Map();
		const options = [];
		for (const lang of this.knownLanguages) {
			if (special.has(lang)) continue;
			const users = speakers.get(lang) ?? [];
			options.push({
				id: lang,
				label: this.provider.getLabel(lang),
				style: this._getFontStyle(lang, { size: false }),
				sample: this.getSample(lang),
				group: isGM && !users.length ? "unknown" : "known",
				isDefault: lang === this.defaultLanguage,
				users
			});
		}
		this.picker.setOptions(options, this.defaultLanguage);
	}

	/** Para cada idioma, quais jogadores o entendem e com quais personagens. */
	#getSpeakers() {
		const speakers = new Map();
		const ownedActors = game.actors.filter((actor) => actor.hasPlayerOwner);
		const all = Object.keys(this.provider.languages);
		const languages = new Map(ownedActors.map((actor) => {
			const [known] = this.getUserLanguages([actor]);
			const everything = [this.omniglot, this.truespeech, this.comprehendLanguages].some((key) => key && known.has(key));
			if (everything) all.forEach((key) => known.add(key));
			if (this.truespeech) known.add(this.truespeech);
			if (this.everyoneSpeaksDefault) known.add(this.defaultLanguage);
			return [actor, known];
		}));
		for (const user of this.provider.filterUsers(ownedActors)) {
			const byLanguage = new Map();
			for (const [actor, known] of languages) {
				if (!actor.testUserPermission(user, "OWNER")) continue;
				for (const lang of known) {
					if (!byLanguage.has(lang)) byLanguage.set(lang, []);
					byLanguage.get(lang).push(actor.name);
				}
			}
			for (const [lang, actors] of byLanguage) {
				if (!speakers.has(lang)) speakers.set(lang, []);
				speakers.get(lang).push({ name: user.name, color: String(user.color?.css ?? user.color ?? "#888"), actors: actors.join(", ") });
			}
		}
		return speakers;
	}

	/* -------------------------------------------- */
	/*  Embaralhar                                  */
	/* -------------------------------------------- */

	/**
	 * Embaralha um texto. "default": a mesma frase no mesmo idioma sai sempre igual.
	 * "unique": muda a cada mensagem. "none": mantém as letras e só troca o alfabeto.
	 */
	scrambleString(string, salt, lang) {
		const { rng = "default" } = this.provider.languages[lang] ?? {};
		// Fontes de runas não têm letras acentuadas: tira os acentos no modo sem sorteio.
		const font = this.#getFont(lang);
		if (font.script) return this.#worldText(string, font, rng, rng === "unique" ? `${salt}|${lang}` : lang, lang);
		if (rng === "none") return swapLetters(toLatin(string), font);
		const { alphabeticOnly, logographical } = font;
		return swapLetters(scrambleText(string, {
			seed: rng === "unique" ? `${salt}|${lang}` : lang,
			alphabeticOnly,
			logographical,
			keepPunctuation: getSetting("RuneRegex")
		}), font);
	}

	/** Runas de exemplo para a janela de configuração, com um alfabeto e modo ainda não salvos. */
	previewText(text, font, rng, lang = "") {
		if (font.script) return this.#worldText(text, font, rng, lang || "preview", lang);
		if (rng === "none") return swapLetters(toLatin(text), font);
		const { alphabeticOnly, logographical } = font;
		return swapLetters(scrambleText(text, { seed: "preview", alphabeticOnly, logographical, keepPunctuation: getSetting("RuneRegex") }), font);
	}

	/** Texto inventado com as letras de uma escrita real, no jeito do idioma. */
	#worldText(text, font, rng, seed, lang) {
		const data = WORLD_LANGUAGES[lang];
		const letters = data?.font.toLowerCase() === font.script ? data.letters : undefined;
		return worldText(text, { script: font.script, letters, seed, cipher: rng === "none" });
	}

	/** Amostra de um idioma: o nome nele mesmo, se for real, ou o nome em runas. */
	getSample(lang, fontName = this.provider.getLanguageFont(lang), label = this.provider.getLabel(lang)) {
		const font = this.provider.fonts[fontName] ?? this.provider.fonts[this.provider.defaultFont];
		const data = WORLD_LANGUAGES[lang];
		if (!font.script) return sampleText(label, font);
		if (data?.native && data.font === fontName) return data.native;
		return SCRIPTS[font.script].sample;
	}

	/** Direção da escrita: "rtl" em árabe e hebraico. */
	getDirection(lang) {
		return SCRIPTS[this.#getFont(lang).script]?.dir ?? "ltr";
	}

	scrambleHTML(html, salt, lang) {
		return transformHTML(html, (text) => this.scrambleString(text, salt, lang));
	}

	#getFont(lang) {
		return this.provider.fonts[this.provider.getLanguageFont(lang)] ?? this.provider.fonts[this.provider.defaultFont];
	}

	/** CSS do alfabeto de um idioma. */
	_getFontStyle(lang, { size = true } = {}) {
		const { fontFamily, fontSize } = this.#getFont(lang);
		const family = fontFamily === "inherit" ? "" : `font-family: "${fontFamily.replace(/["\\;]/g, "")}";`;
		return `${family}${size ? ` font-size: ${Number(fontSize) || 100}%;` : ""}`;
	}

	/* -------------------------------------------- */
	/*  Chat                                        */
	/* -------------------------------------------- */

	/** Idioma de uma mensagem. Lê também mensagens antigas do Polyglot, se ele estiver desligado. */
	getMessageLanguage(message) {
		const own = message.flags?.[MODULE_ID]?.[FLAG];
		if (own || game.modules.get("polyglot")?.active) return own ?? "";
		return message.flags?.polyglot?.language ?? "";
	}

	/** Todas as cópias das mensagens na tela: barra lateral, notificações e janela destacada. */
	updateChatMessages() {
		if (!getSetting("enableChatFeatures")) return;
		const documents = new Set([document]);
		for (const app of foundry.applications?.instances?.values?.() ?? []) {
			if (app.element?.ownerDocument) documents.add(app.element.ownerDocument);
		}
		const atBottom = ui.chat?.isAtBottom;
		for (const doc of documents) {
			for (const html of doc.querySelectorAll(".message[data-message-id]")) {
				const message = game.messages.get(html.dataset.messageId);
				if (message) this.renderChatMessageHTML(message, html);
			}
		}
		if (atBottom) ui.chat.scrollBottom?.();
	}

	/**
	 * Decide o que este usuário vê em um cartão de chat.
	 * @param {ChatMessage} message
	 * @param {HTMLElement} html
	 */
	renderChatMessageHTML(message, html) {
		const lang = this.getMessageLanguage(message);
		if (!lang || !message.visible || message.isContentVisible === false) return;
		const container = html.querySelector(".message-content");
		if (!container) return;

		// Parte sempre do texto original: assim a mensagem pode ir e voltar entre runas e tradução.
		if (!this.#originals.has(container)) this.#originals.set(container, container.innerHTML);
		const original = this.#originals.get(container);

		const { isGM } = game.user;
		const known = this.isLanguageKnown(lang);
		const understood = this.isLanguageUnderstood(lang);
		const scrambled = this.shouldScramble(lang);
		const forced = this.#forced.has(message.id);
		const showIndicators = isGM || ((known || understood) && !getSetting("hideTranslation"));
		const label = this.provider.getLabel(lang);
		// Quem entende só por magia lê a mensagem, mas não sabe qual é o idioma.
		const canName = isGM || known || this._isTruespeech(lang);

		const runes = document.createElement("div");
		runes.className = "arkh-original";
		runes.style.cssText = this._getFontStyle(lang);
		runes.dir = this.getDirection(lang);

		const translation = document.createElement("div");
		translation.className = "arkh-translation";
		translation.innerHTML = original;
		if (showIndicators) {
			translation.dataset.arkhLabel = canName
				? game.i18n.format("ARKHRON_LANG.Chat.TranslatedFrom", { language: label })
				: game.i18n.localize("ARKHRON_LANG.Chat.Translated");
		}

		const showRunes = scrambled || (isGM && forced)
			|| (getSetting("displayTranslated") && lang !== this.defaultLanguage);
		const showText = !scrambled || forced;
		if (showRunes) {
			runes.innerHTML = this.scrambleHTML(original, message.id, lang);
			container.replaceChildren(...(showText ? [runes, translation] : [runes]));
		} else {
			container.innerHTML = original;
		}

		for (const old of html.querySelectorAll(".arkh-globe")) old.remove();
		if (!showIndicators) return;
		const state = (isGM && !getSetting("runifyGM")) || known ? "known" : understood ? "understood" : "unknown";
		const clickable = isGM && (scrambled || !getSetting("displayTranslated"));
		const globe = document.createElement(clickable ? "a" : "span");
		globe.className = `arkh-globe ${state}`;
		globe.innerHTML = "<i class=\"fa-solid fa-globe\" inert></i>";
		globe.dataset.tooltip = escapeHTML(canName ? label : game.i18n.localize("ARKHRON_LANG.Chat.UnknownLanguage"));
		globe.dataset.tooltipDirection = "LEFT";
		if (clickable) {
			globe.addEventListener("click", (event) => {
				event.preventDefault();
				event.stopPropagation();
				if (forced) this.#forced.delete(message.id);
				else this.#forced.add(message.id);
				this.renderChatMessageHTML(message, html);
			});
		}
		(html.querySelector(".message-metadata") ?? html.querySelector(".message-header"))?.append(globe);
	}

	_allowOOC() {
		switch (getSetting("oocMode")) {
			case "all": return true;
			case "gm": return game.user.isGM;
			case "players": return !game.user.isGM;
			default: return false;
		}
	}

	/** Links, imagens, rolagens embutidas e referências (@UUID) não são falas. */
	_isMessageLink(content) {
		return /@[A-Za-z]+\[|https?:\/\/\S+|<img\s|\[\[.*?\]\]/i.test(content ?? "");
	}

	/** Marca a mensagem com o idioma escolhido, no computador de quem envia. */
	preCreateChatMessage(message, data, options) {
		if (!this.picker?.enabled) return;
		const { flags, rolls, style } = message;
		if (rolls?.length || this._isMessageLink(message.content)) return;
		const { IC, OOC } = CONST.CHAT_MESSAGE_STYLES;
		if (style !== IC && (style !== OOC || !this._allowOOC())) return;
		if (Object.hasOwn(options ?? {}, "messageMode") && options.messageMode === undefined) return;
		// Narração do Cautious GM Tools e do Narrator Tools.
		if (flags?.cgmp?.subType === 1) return;
		if (["description", "narration", "notification"].includes(flags?.["narrator-tools"]?.type)) return;
		if (this.getMessageLanguage(message)) return;
		const lang = this.picker.value;
		if (lang) message.updateSource({ [`flags.${MODULE_ID}.${FLAG}`]: lang });
	}

	/** Desligado com o botão direito, o seletor volta sozinho depois de 8 horas (como no Polyglot). */
	#isSelectorEnabled() {
		const { enabled, timestamp } = getSetting("selector");
		return enabled || (Date.now() - timestamp) > 8 * 3600000;
	}

	/** Coloca o seletor junto da caixa de texto, onde quer que o Foundry a tenha posto. */
	renderChatInput(app, elements) {
		const input = elements?.["#chat-message"] ?? app?.element?.querySelector?.("#chat-message") ?? document.querySelector("#chat-message");
		if (!input) return;
		this.picker ??= new LanguagePicker({
			enabled: this.#isSelectorEnabled(),
			onToggle: (enabled) => setSetting("selector", { enabled, timestamp: Date.now() })
		});
		if (this.picker.element.nextElementSibling !== input) input.before(this.picker.element);
		if (game.ready) this.updateUserLanguages();
	}

	/* -------------------------------------------- */
	/*  Diários e descrições                        */
	/* -------------------------------------------- */

	/** Idiomas oferecidos no editor: todos para o Mestre, os próprios para o jogador. */
	getLanguagesForEditor() {
		const { omniglot, comprehendLanguages, truespeech } = this;
		const keys = game.user.isGM ? Object.keys(this.provider.languages) : [...new Set([...this.knownLanguages, ...this.literateLanguages])];
		return keys
			.filter((key) => ![omniglot, comprehendLanguages, truespeech].includes(key))
			.map((key) => ({ key, title: this.provider.getLabel(key) }))
			.sort((a, b) => a.title.localeCompare(b.title, game.i18n.lang));
	}

	getProseMirrorMenuDropDowns(menu, items) {
		const mark = menu.schema?.marks?.span;
		if (!items?.format?.entries || !mark) return;
		const children = this.getLanguagesForEditor().map(({ key, title }) => {
			const attributes = { class: JOURNAL_CLASS, "data-language": key };
			return {
				action: `arkh-${key}`,
				title,
				mark,
				attrs: attributes,
				cmd: ProseMirror.commands.toggleMark(mark, { _preserve: attributes })
			};
		});
		if (children.length) items.format.entries.push({ action: "arkhron-languages", title: game.i18n.localize("ARKHRON_LANG.Journal.Menu"), children });
	}

	/** Embaralha (ou restaura) os trechos de uma janela. Pode rodar várias vezes sem efeito colateral. */
	renderSheet(app, html) {
		const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element;
		if (!root?.querySelectorAll) return;
		const owner = game.user.isGM || app.document?.isOwner;
		// A página de diário segue o botão da janela do diário a que pertence.
		const journal = app.document?.documentName === "JournalEntryPage" ? app.document.parent?.sheet : null;
		const runes = this.#runes.has(app) || (!!journal && this.#runes.has(journal));
		for (const span of root.querySelectorAll(JOURNAL_SELECTOR)) {
			// Nunca mexe no texto dentro de um editor aberto: o embaralhado seria salvo por cima do original.
			if (span.closest("[contenteditable='true'], .ProseMirror")) continue;
			const lang = span.dataset.language;
			const hide = runes || (!owner && !this.canRead(lang));
			this.#toggleSpan(span, lang, hide, app.document?.id ?? "");
		}
	}

	#toggleSpan(span, lang, hide, salt) {
		const saved = this.#originals.get(span);
		if (hide) {
			if (saved) return;
			this.#originals.set(span, { html: span.innerHTML, style: span.style.cssText, dir: span.dir });
			span.innerHTML = this.scrambleHTML(span.innerHTML, salt, lang);
			span.style.cssText = this._getFontStyle(lang, { size: !getSetting("IgnoreJournalFontSize") });
			span.dir = this.getDirection(lang);
			span.dataset.tooltip = "????";
			return;
		}
		if (saved) {
			span.innerHTML = saved.html;
			span.style.cssText = saved.style;
			span.dir = saved.dir;
			this.#originals.delete(span);
		}
		span.dataset.tooltip = escapeHTML(this.provider.getLabel(lang));
		span.dataset.tooltipDirection = "UP";
	}

	updateOpenSheets() {
		for (const app of foundry.applications?.instances?.values?.() ?? []) {
			if (app.document && app.element) this.renderSheet(app, app.element);
		}
	}

	/** Botão "Alternar runas" no cabeçalho, para o Mestre ou dono ver como fica para quem não entende. */
	getHeaderControls(app, controls) {
		const ActorSheet = foundry.applications.sheets?.ActorSheetV2;
		// Só na ficha: outras janelas do sistema também apontam para o ator.
		const isSheet = app.document?.documentName === "Actor" && ((ActorSheet && app instanceof ActorSheet) || app.document.sheet === app);
		if (game.user.isGM && isSheet && app.options?.actions) {
			app.options.actions.arkhActorLanguages = () => this.api.editActorLanguages(app.document);
			controls.push({ action: "arkhActorLanguages", icon: "fa-solid fa-language", label: "ARKHRON_LANG.Actor.button", visible: true });
		}
		if (!app.document || !(game.user.isGM || app.document.isOwner)) return;
		const isJournal = app.document.documentName === "JournalEntry";
		if (!app.options?.actions || controls.some((control) => control.action === "arkhToggleRunes")) return;
		// "actions" funciona na V13 e na V14; "onClick" no próprio controle só existe na V14.
		app.options.actions.arkhToggleRunes = () => {
			if (this.#runes.has(app)) this.#runes.delete(app);
			else this.#runes.add(app);
			this.renderSheet(app, app.element);
		};
		controls.push({
			action: "arkhToggleRunes",
			icon: "fa-solid fa-language",
			label: "ARKHRON_LANG.Journal.ToggleRunes",
			visible: () => isJournal || !!app.element?.querySelector(JOURNAL_SELECTOR)
		});
	}

	/* -------------------------------------------- */
	/*  API de provedores                           */
	/* -------------------------------------------- */

	#registerModule(moduleId, Provider) {
		if (moduleId === MODULE_ID || !game.modules.get(moduleId)?.active) {
			console.warn(`${TITLE} | Registro ignorado: "${moduleId}" não é um módulo ativo.`);
			return;
		}
		this.#register(`module.${moduleId}`, Provider);
	}

	#register(id, Provider) {
		this.providers[id] = new Provider(id);
	}

	/* -------------------------------------------- */
	/*  Inicialização                               */
	/* -------------------------------------------- */

	init() {
		const Native = SYSTEM_PROVIDERS[game.system.id] ?? GenericLanguageProvider;
		const nativeId = `native.${game.system.id}`;
		this.#register(nativeId, Native);
		Hooks.callAll("arkhronLanguages.init", this.api);

		const ids = Object.keys(this.providers);
		const id = ids.find((key) => key.startsWith("system.")) ?? ids.find((key) => key.startsWith("module.")) ?? nativeId;
		this.provider = this.providers[id];
		for (const [key, data] of Object.entries(this.provider.settings)) addSetting(key, data);
		this.provider.init();

		if (getSetting("exportFonts")) Object.assign(CONFIG.fontDefinitions, getFontDefinitions());

		if (getSetting("enableChatFeatures")) {
			Hooks.on("renderChatInput", (app, elements) => this.renderChatInput(app, elements));
			Hooks.on("preCreateChatMessage", (message, data, options) => this.preCreateChatMessage(message, data, options));
			Hooks.on("renderChatMessageHTML", (message, html) => this.renderChatMessageHTML(message, html));
			registerChatBubbles(this);
		}

		const refresh = () => this.refresh();
		Hooks.on("controlToken", refresh);
		Hooks.on("updateActor", refresh);
		Hooks.on("createActor", refresh);
		Hooks.on("deleteActor", refresh);
		Hooks.on("createActiveEffect", refresh);
		Hooks.on("updateActiveEffect", refresh);
		Hooks.on("deleteActiveEffect", refresh);
		// Em alguns sistemas cada idioma é uma perícia, ou vem de um item da ficha.
		Hooks.on("createItem", refresh);
		Hooks.on("updateItem", refresh);
		Hooks.on("deleteItem", refresh);
		Hooks.on("canvasReady", refresh);
		Hooks.on("updateUser", refresh);

		Hooks.on("renderDocumentSheetV2", (app, html) => this.renderSheet(app, html));
		Hooks.on("getHeaderControlsApplicationV2", (app, controls) => this.getHeaderControls(app, controls));
		// Fichas antigas (Application V1), ainda usadas por vários sistemas.
		Hooks.on("getActorSheetHeaderButtons", (app, buttons) => {
			const actor = app.document ?? app.actor;
			if (!game.user.isGM || actor?.documentName !== "Actor") return;
			buttons.unshift({
				class: "arkh-actor-languages",
				icon: "fa-solid fa-language",
				label: game.i18n.localize("ARKHRON_LANG.Actor.button"),
				onclick: () => this.api.editActorLanguages(actor)
			});
		});
		Hooks.on("getProseMirrorMenuDropDowns", (menu, items) => this.getProseMirrorMenuDropDowns(menu, items));
	}

	/** Em "setup" o sistema já traduziu os idiomas e os atores ainda não foram preparados. */
	setup() {
		this.provider.load();
	}

	ready() {
		if (game.user.isGM && game.modules.get("polyglot")?.active) {
			ui.notifications.warn("ARKHRON_LANG.PolyglotActive", { localize: true, permanent: true });
		}
		if (game.user.isGM && game.user.character) {
			ui.notifications.warn("ARKHRON_LANG.GMCharacter", { localize: true });
		}
		if (this.provider.discover()) this.provider.load();
		this.provider.ready();
		// O chat pode ter sido desenhado antes do "ready".
		if (getSetting("enableChatFeatures") && !this.picker) this.renderChatInput(ui.chat, null);
		this.refresh({ force: true });
		Hooks.callAll("arkhronLanguages.ready", this.api);
		askLanguageSet();
	}
}
