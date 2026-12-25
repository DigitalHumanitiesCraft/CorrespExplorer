// The chosen language with its text, numbers, dates and sorting.
import de from './de.js';
import en from './en.js';
import collected from './text-collected.js';
import entry from './text-entry.js';
import explorer from './text-explorer.js';
import help from './text-help.js';

export const CATALOGUES = { de: { ...de, entry: entry.de, explorer: explorer.de, collected: collected.de, help: help.de }, en: { ...en, entry: entry.en, explorer: explorer.en, collected: collected.en, help: help.en } };
const REGIONS = { de: 'de-DE', en: 'en-GB' };
const STORED = 'correspexplorer-language';
export const LANGUAGES = Object.keys(CATALOGUES);

export let t = CATALOGUES.de;
export let language = 'de';
let numbers, shares, dates, months, names, sorter;

export function firstLanguage(fromAddress) {
    let stored = null;
    try { stored = localStorage.getItem(STORED); } catch { /* storage can be switched off, the browser language decides then */ }
    return [fromAddress, stored, navigator.language?.slice(0, 2)].find(code => LANGUAGES.includes(code)) || 'en';
}

export function useLanguage(code, { remember = false } = {}) {
    language = code;
    t = CATALOGUES[code];
    const region = REGIONS[code];
    numbers = new Intl.NumberFormat(region);
    shares = [0, 1].map(digits => new Intl.NumberFormat(region, { style: 'percent', maximumFractionDigits: digits }));
    dates = new Intl.DateTimeFormat(region, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    months = new Intl.DateTimeFormat(region, { month: 'long', year: 'numeric', timeZone: 'UTC' });
    names = new Intl.DisplayNames([region], { type: 'language', fallback: 'none' });
    sorter = new Intl.Collator(region);
    if (remember) try { localStorage.setItem(STORED, code); } catch { /* the address still holds the language */ }
}

export const number = n => numbers.format(n);
/** A share as a percentage, a small one with one more digit so that it is not zero. */
export const percent = share => shares[Number(share < 0.1)].format(share);
export const compare = (a, b) => sorter.compare(a, b);
export const counted = (form, n) => form(n, number(n));

/** A date as exact as the source gives it. */
export function dateText(iso) {
    if (iso.length === 4) return iso;
    const date = new Date(iso.length === 7 ? `${iso}-01` : iso);
    return (iso.length === 7 ? months : dates).format(date);
}

/** A day or month of an unknown year, written "--04-14" or "--04" in the source. */
export function yearlessText(value) {
    const [month, day] = value.slice(2).split('-'), form = { month: 'long', ...(day && { day: 'numeric' }), timeZone: 'UTC' };
    return t.explorer.yearUnknown(new Intl.DateTimeFormat(REGIONS[language], form).format(new Date(`2000-${month}-${day || '01'}`)));
}

/** Languages of letters are named by the browser. The source writes "None" for Ladin. */
export function languageName(code, label) {
    try { return names.of(code === 'None' ? 'lld' : code) || label; } catch { return label; }
}

/** The name a language has in the interface, for topics the source names by a language number of Lexvo. */
export function topicLanguage(key) {
    const code = key.match(/lexvo\.org\/id\/iso639-3\/([a-z]{3})$/)?.[1];
    return code ? languageName(code, '') : '';
}

/** "13.7.1884", "7.1884", "13 July 1884", "Juli 1884", "1884" or an ISO date as the start of an ISO date. */
export function readDate(text) {
    const pad = n => String(n).padStart(2, '0');
    const iso = (y, m, d) => {
        if (m && (m < 1 || m > 12) || d && new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== Number(d)) return null;
        return [y, m && pad(m), d && pad(d)].filter(Boolean).join('-');
    };
    const clean = text.trim().toLowerCase();
    let match = clean.match(/^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/);
    if (match) return iso(match[1], match[2], match[3]);
    match = clean.match(/^(?:(\d{1,2})[./]\s*)?(\d{1,2})[./]\s*(\d{4})$/);
    if (match) return iso(match[3], match[2], match[1]);
    match = clean.match(/^(?:(\d{1,2})\.?\s+)?([a-zäöü]{3,})\.?\s+(\d{4})$/);
    if (!match) return null;
    const month = LANGUAGES.map(code => CATALOGUES[code].monthInput.findIndex(m => m.startsWith(match[2]))).find(m => m >= 0);
    return month === undefined ? null : iso(match[3], month + 1, match[1]);
}

/** "1915 bis 1918", "1915-1918" or one date as first and last date. */
export function readSpan(text) {
    const one = readDate(text);
    if (one) return { from: one, to: one };
    const match = text.trim().match(/^(.+?)(?:\s+(?:bis|to|until|-)\s+|\s*[–—]\s*)(.+)$/i) || text.trim().match(/^(\d{4})\s*-\s*(\d{4})$/);
    const to = match && readDate(match[2]);
    // "10 to 16 July 1884" and "Juli bis September 1884" name the month or the year only once
    const from = to && (readDate(match[1]) || (/^\d{1,2}\.?$/.test(match[1]) && to.length === 10
        ? readDate(`${to.slice(0, 8)}${match[1].replace('.', '').padStart(2, '0')}`) : readDate(`${match[1]} ${to.slice(0, 4)}`)));
    return from && to ? (from <= to ? { from, to } : { from: to, to: from }) : null;
}
