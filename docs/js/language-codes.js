// The codes a source gives for the language of a letter. Shared by the import of files and the search.

/** Codes of three letters for languages that also have one of two, so that a language has one code everywhere. */
export const LANGUAGE_CODES_639_2 = {
    ger: 'de', deu: 'de', eng: 'en', fre: 'fr', fra: 'fr', ita: 'it', spa: 'es', por: 'pt',
    lat: 'la', hun: 'hu', dut: 'nl', nld: 'nl', cze: 'cs', ces: 'cs', pol: 'pl', rus: 'ru',
    swe: 'sv', dan: 'da', nor: 'no', yid: 'yi', heb: 'he'
};

/**
 * The languages a target of hasLanguage names, in its order. "la, de" names two languages. "en|de" and "de/fr"
 * leave open which of them it is, one edition says so of all its letters, so they name none. A target of an
 * unknown form stays as it is, as the "None" of the Hugo Schuchardt Archiv, which means Ladin.
 * @param {string|null|undefined} target
 * @returns {string[]}
 */
export function languageCodes(target) {
    const text = (target || '').trim();
    const hsa = text.match(/hsa\.languages#L\.(\d+)/);
    if (hsa) return [`hsa-lang-${hsa[1]}`];
    const lexvo = text.match(/lexvo\.org\/id\/iso639-3\/([a-z]{3})/);
    // BCP 47 named as a web address, as in the Gauss and Bessel edition. Region and script are dropped
    const list = (lexvo ? lexvo[1] : text.replace(/^https?:\/\/\S*?\/bcp47\/?/i, '')).trim();
    if (!list) return [];
    if (/^[a-z]{2,3}(-[a-z0-9]+)*(\s*[|/]\s*[a-z]{2,3}(-[a-z0-9]+)*)+$/i.test(list)) return [];
    if (!/^[a-z]{2,3}(-[a-z0-9]+)*([\s,;]+[a-z]{2,3}(-[a-z0-9]+)*)*$/i.test(list)) return [text];
    return [...new Set(list.toLowerCase().split(/[\s,;]+/).map(code => code.split('-')[0]).map(code => LANGUAGE_CODES_639_2[code] || code))];
}
