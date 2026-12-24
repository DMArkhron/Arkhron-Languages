import LanguageProvider from "./templates/Base.js";
import GenericLanguageProvider from "./templates/Generic.js";
import coc7LanguageProvider from "./coc7.js";
import dnd5eLanguageProvider from "./dnd5e.js";
import pf1LanguageProvider from "./pf1.js";
import pf2eLanguageProvider from "./pf2e.js";
import swadeLanguageProvider from "./swade.js";
import tormenta20LanguageProvider from "./tormenta20.js";

export { LanguageProvider, GenericLanguageProvider };

/** id do sistema no Foundry => leitor de idiomas. Para apoiar outro sistema, acrescente uma linha. */
export const SYSTEM_PROVIDERS = {
	CoC7: coc7LanguageProvider,
	dnd5e: dnd5eLanguageProvider,
	pf1: pf1LanguageProvider,
	pf2e: pf2eLanguageProvider,
	swade: swadeLanguageProvider,
	tormenta20: tormenta20LanguageProvider
};
