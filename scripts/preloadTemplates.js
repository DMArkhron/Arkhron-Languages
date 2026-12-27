import { MODULE_ID } from "./constants.js";

export function preloadTemplates() {
	return foundry.applications.handlebars.loadTemplates(["settings", "actor-languages"].map((name) => `modules/${MODULE_ID}/templates/${name}.hbs`));
}
