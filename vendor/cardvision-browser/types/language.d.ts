/**
 * The language to show: `choice` when it is not "auto" and is the catalog's language or one of
 * `offered`; otherwise the first entry of the whole of `languages` (the browser's list, in order)
 * whose base subtag is the catalog's language or in `offered`; otherwise the catalog's language.
 * A stored choice that is no longer offered therefore follows the browser, and the caller keeps
 * the stored choice. `offered` never needs to contain the catalog's language. It may list a
 * product's interface languages rather than only its card files.
 */
export declare function viewerLanguage(offered: readonly string[], choice?: string, languages?: readonly string[] | undefined, catalog?: string): string;
/**
 * A language's name in its own language, first letter capitalised for a list (`fr` gives
 * "Français", `zh` gives "中文", `ko` gives "한국어"). `displayLocale` names it in another
 * language instead. The code in capitals when `Intl` cannot name it.
 */
export declare function languageName(code: string, displayLocale?: string): string;
