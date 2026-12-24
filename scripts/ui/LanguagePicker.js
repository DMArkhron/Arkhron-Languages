import { escapeHTML } from "../constants.js";

/**
 * Seletor de idioma do chat. Interface própria, no lugar da biblioteca Tom Select usada pelo Polyglot.
 * Mostra o nome do idioma, uma amostra do alfabeto e, para o Mestre, um ponto por jogador que o entende.
 */
export class LanguagePicker {
	#options = [];

	#value = "";

	#enabled = true;

	#onToggle;

	#outside = null;

	constructor({ enabled = true, onToggle } = {}) {
		this.#onToggle = onToggle;
		this.element = document.createElement("div");
		this.element.className = "arkh-picker";
		this.element.innerHTML = `
			<div class="arkh-picker-menu" hidden>
				<input type="search" class="arkh-picker-search" autocomplete="off">
				<div class="arkh-picker-list" role="listbox"></div>
			</div>
			<button type="button" class="arkh-picker-button" aria-haspopup="listbox" aria-expanded="false">
				<i class="fa-solid fa-language" inert></i>
				<span class="arkh-picker-label"></span>
				<span class="arkh-picker-sample" aria-hidden="true"></span>
				<i class="fa-solid fa-chevron-up arkh-picker-arrow" inert></i>
			</button>`;
		this.button = this.element.querySelector(".arkh-picker-button");
		this.menu = this.element.querySelector(".arkh-picker-menu");
		this.search = this.element.querySelector(".arkh-picker-search");
		this.list = this.element.querySelector(".arkh-picker-list");
		this.search.placeholder = game.i18n.localize("ARKHRON_LANG.Picker.search");

		this.button.addEventListener("click", () => (this.isOpen ? this.close() : this.open()));
		this.element.addEventListener("contextmenu", (event) => {
			event.preventDefault();
			event.stopPropagation();
			this.close();
			this.enabled = !this.enabled;
			this.#onToggle?.(this.enabled);
		});
		this.search.addEventListener("input", () => this.#renderList());
		this.list.addEventListener("click", (event) => {
			const row = event.target.closest("[data-lang]");
			if (row) this.#choose(row.dataset.lang);
		});
		// As teclas não podem chegar ao Foundry: Esc abriria o menu principal, setas moveriam tokens.
		this.element.addEventListener("keydown", (event) => this.#onKeydown(event));
		this.enabled = enabled;
	}

	get value() {
		return this.#value;
	}

	set value(lang) {
		if (!this.#options.some((option) => option.id === lang)) return;
		this.#value = lang;
		this.#renderButton();
	}

	get enabled() {
		return this.#enabled;
	}

	set enabled(value) {
		this.#enabled = !!value;
		this.element.classList.toggle("disabled", !this.#enabled);
		this.button.setAttribute("aria-disabled", String(!this.#enabled));
		this.#renderButton();
	}

	get isOpen() {
		return !this.menu.hidden;
	}

	/** Troca a lista mantendo a escolha atual, se o personagem ainda fala aquele idioma. */
	setOptions(options, defaultLanguage) {
		const lang = game.i18n.lang;
		this.#options = options.sort((a, b) =>
			(a.group === b.group ? 0 : a.group === "known" ? -1 : 1)
			|| Number(b.isDefault) - Number(a.isDefault)
			|| a.label.localeCompare(b.label, lang));
		const has = (id) => this.#options.some((option) => option.id === id);
		if (!has(this.#value)) this.#value = has(defaultLanguage) ? defaultLanguage : this.#options[0]?.id ?? "";
		this.#renderButton();
		if (this.isOpen) this.#renderList();
	}

	open() {
		if (!this.#enabled) return;
		this.search.value = "";
		this.menu.hidden = false;
		this.button.setAttribute("aria-expanded", "true");
		this.search.hidden = this.#options.length < 8;
		this.#renderList();
		(this.search.hidden ? this.list.querySelector(".selected") ?? this.list.firstElementChild : this.search)?.focus();
		this.list.querySelector(".selected")?.scrollIntoView({ block: "nearest" });
		const doc = this.element.ownerDocument;
		this.#outside = (event) => {
			if (!this.element.contains(event.target)) this.close();
		};
		doc.addEventListener("pointerdown", this.#outside, true);
	}

	close() {
		if (!this.isOpen) return;
		this.menu.hidden = true;
		this.button.setAttribute("aria-expanded", "false");
		this.element.ownerDocument.removeEventListener("pointerdown", this.#outside, true);
	}

	#choose(lang) {
		this.value = lang;
		this.close();
		this.element.parentElement?.querySelector("#chat-message")?.focus();
	}

	#onKeydown(event) {
		if (!this.isOpen) return;
		event.stopPropagation();
		const rows = [...this.list.querySelectorAll("[data-lang]")];
		const active = this.element.ownerDocument.activeElement;
		const index = rows.indexOf(active);
		if (event.key === "Escape") {
			event.preventDefault();
			this.close();
			this.button.focus();
		} else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			const step = event.key === "ArrowDown" ? 1 : -1;
			if (index === 0 && step === -1 && !this.search.hidden) this.search.focus();
			else rows[Math.min(Math.max(index + step, 0), rows.length - 1)]?.focus();
		} else if (event.key === "Enter") {
			event.preventDefault();
			const row = rows[index] ?? rows[0];
			if (row) this.#choose(row.dataset.lang);
		}
	}

	#renderButton() {
		const option = this.#options.find(({ id }) => id === this.#value);
		const label = this.element.querySelector(".arkh-picker-label");
		const sample = this.element.querySelector(".arkh-picker-sample");
		label.textContent = this.#enabled
			? game.i18n.format("ARKHRON_LANG.Picker.speaking", { language: option?.label ?? "—" })
			: game.i18n.localize("ARKHRON_LANG.Picker.disabled");
		sample.style.cssText = option?.style ?? "";
		sample.textContent = this.#enabled && option ? option.sample : "";
		this.button.dataset.tooltip = game.i18n.localize(`ARKHRON_LANG.Picker.${this.#enabled ? "hintDisable" : "hintEnable"}`);
		this.button.dataset.tooltipDirection = "UP";
	}

	#renderList() {
		const query = toLetters(this.search.value);
		const options = this.#options.filter(({ label }) => toLetters(label).includes(query));
		const showGroups = options.some(({ group }) => group === "unknown");
		let html = "";
		let group = null;
		for (const option of options) {
			if (showGroups && option.group !== group) {
				group = option.group;
				html += `<div class="arkh-picker-group">${escapeHTML(game.i18n.localize(`ARKHRON_LANG.Picker.${group}`))}</div>`;
			}
			const dots = option.users.map(({ name, color, actors }) =>
				`<i class="arkh-dot" style="background:${escapeHTML(color)}" data-tooltip="${escapeHTML(escapeHTML(`${name} (${actors})`))}"></i>`).join("");
			html += `<button type="button" class="arkh-picker-option${option.id === this.#value ? " selected" : ""}" role="option"
				aria-selected="${option.id === this.#value}" data-lang="${escapeHTML(option.id)}">
				<span class="arkh-picker-name">${escapeHTML(option.label)}</span>
				<span class="arkh-picker-dots">${dots}</span>
				<span class="arkh-picker-sample" style="${escapeHTML(option.style)}" aria-hidden="true">${escapeHTML(option.sample)}</span>
			</button>`;
		}
		this.list.innerHTML = html || `<div class="arkh-picker-group">${escapeHTML(game.i18n.localize("ARKHRON_LANG.Picker.empty"))}</div>`;
	}
}

/** Para a busca: "dracônico" e "draconico" são equivalentes. */
function toLetters(text) {
	return String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
