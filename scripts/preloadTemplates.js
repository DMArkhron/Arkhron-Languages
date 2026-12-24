import { MODULE_ID } from "./constants.js";

export function preloadTemplates() {
	return foundry.applications.handlebars.loadTemplates([`modules/${MODULE_ID}/templates/settings.hbs`]);
}
