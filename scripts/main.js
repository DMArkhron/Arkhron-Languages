import { ArkhronLanguages } from "./arkhron-languages.js";
import { MODULE_ID } from "./constants.js";
import { preloadTemplates } from "./preloadTemplates.js";
import { registerSettings } from "./settings.js";
import { registerTours } from "./tour.js";

Hooks.once("init", () => {
	registerSettings();
	game.arkhronLanguages = new ArkhronLanguages();
	game.modules.get(MODULE_ID).api = game.arkhronLanguages.api;
	game.arkhronLanguages.init();
	preloadTemplates();
});

Hooks.once("setup", () => {
	game.arkhronLanguages.setup();
	registerTours();
});

Hooks.once("ready", () => game.arkhronLanguages.ready());
