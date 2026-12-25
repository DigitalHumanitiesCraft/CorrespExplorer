// Shared utility functions for CorrespExplorer
// Used by the explorer, the Datenkorb page, the parser and the view modules

/**
 * Debounce function - delays execution until after wait milliseconds
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} - Debounced function
 */
export function debounce(fn, delay) {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn(...args), delay);
    };
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} - Escaped HTML
 */
export function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    // Quotes are escaped too, because results are interpolated into attribute values
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Return the URL only if it uses the http or https scheme
 * @param {string} url - URL from CMIF or loaded JSON
 * @returns {string} - The URL, or '' for any other scheme or invalid input
 */
export function safeUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

/**
 * Check a ?json= parameter: only same-origin relative paths to .json files under data/
 * @param {string} path - Value of the json URL parameter
 * @returns {boolean}
 */
export function isAllowedJsonPath(path) {
    if (typeof path !== 'string') return false;
    if (!/^data\/[\w\-./]+\.json$/.test(path)) return false;
    return !path.split('/').includes('..');
}

// HTTP/2 responses carry no status text, so the common codes get their own German reason
const HTTP_REASONS = { 401: 'Anmeldung erforderlich', 403: 'Zugriff verweigert', 404: 'Datei nicht gefunden', 410: 'Datei entfernt', 500: 'Fehler auf dem Server', 502: 'Server nicht erreichbar', 503: 'Dienst nicht verfügbar' };

/** An error with a German text for this interface and a code by which another one finds its own words. */
export const failure = (code, message, details = {}) => Object.assign(new Error(message), { code, ...details });

/**
 * Readable message for an HTTP error status
 * @param {number} status
 * @param {string} [statusText] - Reason phrase of the response, empty under HTTP/2
 * @returns {string}
 */
export function httpErrorMessage(status, statusText = '') {
    const reason = HTTP_REASONS[status] || statusText;
    return reason ? `HTTP ${status} (${reason})` : `HTTP ${status}`;
}

/**
 * The OpenFreeMap style names icons its sprite lacks (circle-11); a transparent pixel stands in,
 * so the console stays free of a warning per map view that says nothing about the data
 * @param {Object} map - maplibregl.Map
 */
export function ignoreMissingStyleImages(map) {
    map.on('styleimagemissing', (e) => {
        if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) });
    });
}

// Parameters that select the dataset, the shared basket or a one-time notice, not the filter state
const NON_FILTER_PARAMS = new Set(['view', 'variant', 'compareMode', 'compareA', 'compareB', 'compareC', 'compareYear', 'day', 'dayDirection', 'search', 'letter', 'placeDetail', 'placeRole', 'layout', 'sort', 'calendarYear', 'calendarDay', 'json', 'cs', 'notice']);

/**
 * Whether two URLs carry the same filters, ignoring view, dataset and basket parameters. The
 * explorer uses it on Back: the same filters need only a view switch, others a reload.
 * @param {URLSearchParams} a
 * @param {URLSearchParams} b
 * @returns {boolean}
 */
export function sameFilterParams(a, b) {
    const key = params => [...params.entries()]
        .filter(([name]) => !NON_FILTER_PARAMS.has(name) && !name.startsWith('basket_'))
        .map(([name, value]) => `${name}=${value}`)
        .sort()
        .join('&');
    return key(a) === key(b);
}

/**
 * Whether a letter is dated only to a span reaching into a later year, such as 1822 to 1922. Its
 * start year says nothing about when it was written, so year bars and the dataset period leave it
 * out (decision E5 of 2026-11-05, NFR-04).
 * @param {Object} letter
 * @returns {boolean}
 */
export function isMultiYearSpan(letter) {
    if (letter?.datePrecision !== 'range' || !letter.year || !letter.dateTo) return false;
    const endYear = parseInt(String(letter.dateTo).substring(0, 4), 10);
    return Number.isFinite(endYear) && endYear > letter.year;
}

/** The year assigned to an annual bin by the explorer (NFR-04). */
export function axisYear(letter, { includeSpans = false } = {}) {
    const year = letter?.year;
    if (!Number.isInteger(year) || year < 1400 || year > 2100 || letter.dateBound || letter.dateImplausible) return null;
    // "1972 to 1792" contradicts itself, so neither year is the one of the letter
    if (letter.dateTo && parseInt(String(letter.dateTo).substring(0, 4), 10) < year) return null;
    return !includeSpans && isMultiYearSpan(letter) ? null : year;
}

// Spans have their own bin. An off-axis letter can still have a textual date or a known bound.
export function isOffYearAxis(letter) {
    return axisYear(letter) === null && !isMultiYearSpan(letter);
}

/**
 * First and last year of the letters that can be placed in a year, without multi-year spans and
 * implausible years. With includeSpans the start years of spans count as well, for datasets
 * that hold nothing else.
 * @param {Array} letters
 * @param {{includeSpans?: boolean}} [options]
 * @returns {{min: number, max: number}|null}
 */
export function datedYearRange(letters, { includeSpans = false } = {}) {
    let min = Infinity;
    let max = -Infinity;
    for (const letter of letters) {
        const year = axisYear(letter, { includeSpans });
        if (year === null) continue;
        if (year < min) min = year;
        if (year > max) max = year;
    }
    return min <= max ? { min, max } : null;
}

/**
 * Quote a value as a CSV cell. A leading =, +, - or @ gets an apostrophe, so spreadsheet
 * programs do not evaluate names or places from CMIF as formulas.
 * @param {*} value
 * @returns {string}
 */
export function csvCell(value) {
    let text = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Download file helper
 * @param {string} content - File content
 * @param {string} filename - Name for downloaded file
 * @param {string} mimeType - MIME type
 */
export function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Show a toast notification, replacing any toast still on screen.
 * @param {string} message - Message to show
 * @param {number} duration - Duration in ms (default 3000)
 */
export function showToast(message, duration = 3000) {
    document.querySelector('.toast-notification')?.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
        <span class="toast-message">${escapeHtml(message)}</span>
        <button type="button" class="toast-close" aria-label="Meldung schließen"><i class="fas fa-times"></i></button>
    `;
    document.body.appendChild(toast);

    const hide = () => {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 300);
    };
    toast.querySelector('.toast-close').addEventListener('click', hide);
    requestAnimationFrame(() => toast.classList.add('toast-show'));
    setTimeout(hide, duration);
}

/**
 * True when the operating system asks for reduced motion (WCAG 2.3.3)
 * @returns {boolean}
 */
export function prefersReducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Duration of an animated transition: the given milliseconds, or 0 under reduced motion
 * @param {number} ms
 * @returns {number}
 */
export function motionMs(ms) {
    return prefersReducedMotion() ? 0 : ms;
}

/**
 * Under reduced motion a d3 force simulation does not animate: the layout is computed in
 * advance and drawn once through the tick handler, which must be registered before the call.
 * Dragging a node still moves it, because that motion follows the user's hand.
 * @param {Object} simulation - d3.forceSimulation with a tick handler
 */
export function settleWithoutMotion(simulation) {
    if (!prefersReducedMotion()) return;
    simulation.stop();
    simulation.tick(Math.ceil(Math.log(simulation.alphaMin()) / Math.log(1 - simulation.alphaDecay())));
    simulation.on('tick')?.();
}

/**
 * Show a modal. The close button and a click on the backdrop close it; keyboard
 * behaviour comes from enableModalKeyboard. The hidden class is the only visibility switch.
 */
export function openModal(modal) {
    modal.style.removeProperty('display');
    modal.classList.remove('hidden');
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.onclick = () => closeModal(modal);
    modal.onclick = (e) => { if (e.target === modal) closeModal(modal); };
}

export function closeModal(modal) {
    modal.classList.add('hidden');
    // Like a native dialog, so what follows from closing holds for button, backdrop and Escape alike
    modal.dispatchEvent(new Event('close'));
}

const DIALOG_SELECTOR = '.modal';
const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

function isShown(el) {
    return el.getClientRects().length > 0;
}

/**
 * Keep Tab and Shift+Tab inside a container: focus wraps from the last shown focusable element
 * to the first and back, and enters the container when it was outside, for the modals.
 * @param {KeyboardEvent} e - keydown event with key Tab
 * @param {HTMLElement} container
 */
function trapTabKey(e, container) {
    const focusable = [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter(isShown);
    if (focusable.length === 0) {
        e.preventDefault();
        return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const inside = container.contains(document.activeElement);
    if (e.shiftKey && (!inside || document.activeElement === first)) {
        last.focus();
        e.preventDefault();
    } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        first.focus();
        e.preventDefault();
    }
}

let dialogHeadingCount = 0;

// A dialog without an accessible name is named by its first heading
function labelDialog(dialog) {
    if (dialog.hasAttribute('aria-labelledby') || dialog.hasAttribute('aria-label')) return;
    const heading = dialog.querySelector('h1, h2, h3, h4');
    if (!heading) return;
    if (!heading.id) heading.id = `dialog-heading-${++dialogHeadingCount}`;
    dialog.setAttribute('aria-labelledby', heading.id);
}

/**
 * Keyboard behaviour for every modal of a page. Opening moves focus into the topmost dialog
 * (its close button first), Tab and Shift+Tab wrap inside it, Escape closes it through its
 * close button, and closing returns focus to the element that had it before. A MutationObserver
 * detects opening and closing, so static modals (hidden class) and generated ones (new element,
 * style.display in older modules) behave alike.
 */
export function enableModalKeyboard() {
    let openDialog = null;
    let returnFocus = null;

    const sync = () => {
        const dialogs = [...document.querySelectorAll(DIALOG_SELECTOR)].filter(isShown);
        const top = dialogs[dialogs.length - 1] || null;
        if (top === openDialog) return;
        if (top) {
            if (!openDialog) returnFocus = document.activeElement;
            top.setAttribute('role', 'dialog');
            top.setAttribute('aria-modal', 'true');
            labelDialog(top);
            if (!top.contains(document.activeElement)) {
                (top.querySelector('.modal-close') || top.querySelector(FOCUSABLE_SELECTOR))?.focus();
            }
        } else if (returnFocus?.isConnected) {
            returnFocus.focus();
        }
        openDialog = top;
    };

    // Only records that touch a dialog run sync: sync measures layout (isShown), and every filter
    // step re-renders large lists and sidebar classes, which would otherwise force a reflow each time
    const touchesDialog = (record) => {
        if (record.type === 'attributes') return record.target.matches?.(DIALOG_SELECTOR) || false;
        return [...record.addedNodes, ...record.removedNodes].some(node =>
            node.nodeType === Node.ELEMENT_NODE && (node.matches(DIALOG_SELECTOR) || node.querySelector(DIALOG_SELECTOR)));
    };
    new MutationObserver((records) => {
        if (records.some(touchesDialog)) sync();
    }).observe(document.body, {
        subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class']
    });

    document.addEventListener('keydown', (e) => {
        if (!openDialog) return;
        if (e.key === 'Escape') {
            const close = openDialog.querySelector('.modal-close');
            if (close) {
                close.click();
            } else {
                closeModal(openDialog);
            }
            e.preventDefault();
        } else if (e.key === 'Tab') {
            trapTabKey(e, openDialog);
        }
    });
}

/**
 * Whether a reference names nobody: the address correspSearch offers for persons without a record, or
 * an authority file without a number. Whole editions give it to dozens of different people, who are told
 * apart by their names only.
 */
export const isNobodysRef = ref => /^(https?:\/\/)?(www\.)?(correspsearch\.net\/unknown|d-nb\.info(\/gnd)?|viaf\.org(\/viaf)?)\/?$/i.test(ref);

/**
 * Parse authority reference URL (VIAF, GND, LC, BNF)
 * @param {string} url - Authority URL
 * @returns {Object|null} - { type, id } or null
 */
export function parseAuthorityRef(url) {
    // Some editions pad the value inside the XML attribute with whitespace.
    url = url?.trim();
    if (!url || isNobodysRef(url)) return null;

    // VIAF
    // CMIF files write both viaf.org/viaf/{id} and the short form viaf.org/{id}
    const viafMatch = url.match(/viaf\.org\/(?:viaf\/)?(\d+)/);
    if (viafMatch) return { type: 'viaf', id: viafMatch[1] };

    // GND
    // Some files write the GND number directly after the host, without "gnd/"
    const gndMatch = url.match(/d-nb\.info\/(?:gnd\/)?(\d[\dX-]*)\/?$/i);
    if (gndMatch) return { type: 'gnd', id: gndMatch[1] };

    // Library of Congress
    const lcMatch = url.match(/id\.loc\.gov\/authorities\/names\/([^\s/]+)/);
    if (lcMatch) return { type: 'lc', id: lcMatch[1] };

    // BNF
    const bnfMatch = url.match(/data\.bnf\.fr\/ark:\/12148\/([^\s/]+)/);
    if (bnfMatch) return { type: 'bnf', id: bnfMatch[1] };

    return { type: 'unknown', id: url };
}

/**
 * Parse GeoNames reference URL
 * @param {string} url - GeoNames URL
 * @returns {Object|null} - { id } or null
 */
export function parseGeoNamesRef(url) {
    if (!url) return null;

    const match = url.match(/geonames\.org\/(\d+)/);
    if (match) return { id: match[1] };

    return null;
}

// Parallel translations of one date count once. Preserve distinct source bounds.
export function sourceDates(letter) {
    const values = new Set();
    for (const { attributes: a } of letter.dateElements || []) {
        const value = [a.when, a.from && 'von ' + a.from, a.to && 'bis ' + a.to,
            a.notBefore && 'frühestens ' + a.notBefore, a.notAfter && 'spätestens ' + a.notAfter]
            .filter(Boolean).join(' ');
        if (value) values.add(value);
    }
    return [...values];
}

/**
 * Classify a TEI date by its attributes, shared by the CMIF parser and the correspSearch loader.
 * Precision levels: day, month, year, range, unknown. Certainty is the source @cert value, or null when absent.
 * @param {{when?: string, from?: string, to?: string, notBefore?: string, notAfter?: string, cert?: string}} attrs
 * @returns {{date: string|null, dateTo: string|null, year: number|null, precision: string, certainty: string|null, bound?: string}}
 */
export function classifyDate({ when, from, to, notBefore, notAfter, cert } = {}) {
    const certainty = cert || null;
    // correspSearch writes exact dates as from="d" to="d"; an interval of one value is that value
    if (!when && from && from === to) return classifyDate({ when: from, cert });
    // One bound alone is an open interval: "not after 1848" names no year the letter belongs to.
    // The bound is kept as the date and named in `bound`, the year stays empty, so the letter
    // stands beside the time axis like a date given only in words
    if (!when && !from && !to && Boolean(notBefore) !== Boolean(notAfter)) {
        return {
            date: notBefore || notAfter, dateTo: null, year: null, precision: 'range', certainty,
            bound: notBefore ? 'notBefore' : 'notAfter'
        };
    }
    const dateStr = when || from || notBefore;
    const dateToStr = to || notAfter || null;

    if (!dateStr && !dateToStr) {
        return { date: null, dateTo: null, year: null, precision: 'unknown', certainty };
    }

    // "--07-29" and "--02" name a day or month of an unknown year. That is no point on the axis;
    // the letter keeps the statement as a date in words
    const partial = String(dateStr || '').match(/^--(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/);
    if (partial) {
        const month = new Date(Date.UTC(2000, Number(partial[1]) - 1, 1)).toLocaleDateString('de-DE', { month: 'long', timeZone: 'UTC' });
        return {
            date: null, dateTo: null, year: null, precision: 'unknown', certainty,
            text: `${partial[2] ? `${Number(partial[2])}. ` : ''}${month}, Jahr unbekannt`,
            // The statement itself, for an interface in another language
            yearless: partial[0]
        };
    }

    const year = dateStr ? parseInt(dateStr.substring(0, 4), 10) : null;

    let precision = 'unknown';
    if ((from && to) || notBefore || notAfter) {
        precision = 'range';
    } else if (when) {
        if (when.length === 10) precision = 'day';       // YYYY-MM-DD
        else if (when.length === 7) precision = 'month'; // YYYY-MM
        else if (when.length === 4) precision = 'year';  // YYYY
    }

    return {
        date: dateStr || dateToStr,
        dateTo: dateToStr,
        year: Number.isNaN(year) ? null : year,
        precision,
        certainty
    };
}

/**
 * Search form of a text: lower case, without diacritics, ß as ss, one apostrophe for all.
 * "Muller" finds "Müller", "D'Ovidio" finds "D´Ovidio".
 * @param {string} text
 * @returns {string}
 */
export function foldText(text) {
    return (text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
        .replace(/[´`‘’ʼ′]/g, "'");
}

/**
 * Text to search in with a term from foldText(). Umlauts are kept in both spellings,
 * so "Meyer-Luebke" and "Meyer-Lubke" both find "Meyer-Lübke".
 * @param {string} text
 * @returns {string}
 */
export function searchableText(text) {
    const folded = foldText(text);
    const spelled = foldText((text || '').normalize('NFC').replace(/[äöü]/gi, c => `${c}e`));
    return spelled === folded ? folded : `${folded}\n${spelled}`;
}

/**
 * Test whether a text from searchableText() holds every word of a query in any order, so "Leo
 * Spitzer" finds "Spitzer, Leo". A word that starts with a day must not start inside a number:
 * "4.2.1912" is not the 14th, and "2. 4. 1912" is one date and not three numbers in any order.
 * @param {string} query
 * @returns {function(string): boolean}
 */
export function wordsMatcher(query) {
    const words = foldText(query).replace(/(\d{1,2}\.)\s+(?=\d)/g, '$1').split(/[\s,]+/).filter(Boolean).map(word =>
        (/^\d{1,2}\./.test(word) ? new RegExp(`(?<!\\d)${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) : word));
    return text => words.every(word => (typeof word === 'string' ? text.includes(word) : word.test(text)));
}

/**
 * @param {string} name
 * @param {string} query
 * @returns {boolean} whether the name holds every word of the query
 */
export function nameMatches(name, query) {
    return wordsMatcher(query)(searchableText(name));
}

/**
 * Key of a correspondent in the person index, filters and basket: authority id, else the id of
 * the edition's own register, else the name. A register id that is only a fragment (#P.7) is
 * unique within its edition, not across editions loaded together
 * @param {{id?: string, name?: string}|null} person
 * @returns {string|null}
 */
export function personKey(person) {
    return person?.id || person?.localRef || person?.name || null;
}

export function letterSenders(letter) {
    return letter?.senders?.length ? letter.senders : (letter?.sender ? [letter.sender] : []);
}

/**
 * All recipients of a letter. Most letters have one; a source that names several keeps them in
 * `recipients`, with the first also in `recipient`.
 * @param {Object|null} letter
 * @returns {Array}
 */
export function letterRecipients(letter) {
    return letter?.recipients || (letter?.recipient ? [letter.recipient] : []);
}

/**
 * Persons by personKey, each once and in the given order; an entry without id and name has no key
 * and stays out
 * @param {Array} persons - for example the senders of one letter
 * @returns {Map<string, Object>}
 */
function personsByKey(persons) {
    const result = new Map();
    for (const person of persons) {
        const key = personKey(person);
        if (key && !result.has(key)) result.set(key, person);
    }
    return result;
}

const everyoneOf = letter => [...letterSenders(letter), ...letterRecipients(letter)];

/**
 * Each person of a letter once, by personKey, the leading sender first, so someone who is sender and
 * recipient counts once. Counts and rankings of persons leave out placeholders (namedPersons).
 * @param {Object} letter
 * @returns {Map<string, Object>}
 */
export function letterParties(letter) {
    return personsByKey(everyoneOf(letter));
}

// What a source writes where it cannot name a person. A described unknown such as "Unbekannt
// (Redakteur)" or "unbekannt (1)" is one certain person to the edition and stays a person.
const UNKNOWN_PERSON_PATTERNS = [
    /^\[?N\.?\s*N\.?\]?$/i,
    /^\[?\?+\]?$/,
    /^\[?(Unbekannt|Unknown|Unidentified|ukjent|anonym(us|a|ous)?)\]?$/i,
    // Bilingual placeholders such as "Unbekannt/Unidentified"
    /^(Unbekannt|Unknown|Unidentified)\s*\/\s*(Unbekannt|Unknown|Unidentified)$/i,
    /^Uidentifisert (person|mann|kvinne)$/i,
    /^(einen? )?Unbekannte[nr]?( Person)?$/i
];

/**
 * Whether an entry is a placeholder and no person. All unnamed writers of an edition can share one
 * such entry, even one with an id, so it stands in no count, ranking or network of persons; its
 * letters stay letters. An id without a name still means one person.
 * @param {{name?: string}|null} person
 * @returns {boolean}
 */
export function isUnnamedPerson(person) {
    const name = (person?.name || '').trim();
    return UNKNOWN_PERSON_PATTERNS.some(p => p.test(name));
}

/**
 * The persons of a letter by personKey, each once and without placeholders
 * @param {Object} letter
 * @param {function(Object): Array} [personsOf] - letterSenders for the senders only
 * @returns {Map<string, Object>}
 */
export function namedPersons(letter, personsOf = everyoneOf) {
    return personsByKey(personsOf(letter).filter(person => !isUnnamedPerson(person)));
}

/**
 * The letters with a placeholder among their persons, which a ranking names at its end
 * @param {Array} letters
 * @param {function(Object): Array} [personsOf] - letterSenders for the senders only
 * @returns {Array}
 */
export function lettersWithUnnamed(letters, personsOf = everyoneOf) {
    return letters.filter(letter => personsOf(letter).some(isUnnamedPerson));
}

/**
 * A correspondent by key, as the letters name that person, also as second sender or recipient
 * @param {string} key - personKey of the person
 * @param {Array} letters
 * @returns {Object|null}
 */
export function findCorrespondent(key, letters) {
    let unnamed = null;
    for (const letter of letters) {
        const person = letterParties(letter).get(key);
        if (person?.name) return person;
        unnamed ??= person || null;
    }
    return unnamed;
}

const mentionKeys = new WeakMap();

/**
 * Key of a mentioned person within one holding. The source may give a mention an id while the letters
 * name the same correspondent without one; the identical name joins the two, and the person keeps the
 * key of the correspondent: its reference within the edition, or the name.
 * @param {Array} letters - all letters of the holding, not a selection
 * @returns {function(Object): string}
 */
export function mentionKeyIn(letters) {
    if (!mentionKeys.has(letters)) {
        const own = new Set();
        const withoutId = new Map();
        for (const letter of letters) {
            for (const person of [...letterSenders(letter), ...letterRecipients(letter)]) {
                own.add(personKey(person));
                if (person && !person.id && !withoutId.has(person.name)) withoutId.set(person.name, personKey(person));
            }
        }
        mentionKeys.set(letters, person => {
            const key = personKey(person);
            return key && !own.has(key) && withoutId.has(person.name) ? withoutId.get(person.name) : key;
        });
    }
    return mentionKeys.get(letters);
}

/**
 * The counts of every list of persons, by personKey and without placeholders: letters sent, letters
 * received, letters in all, and the letters of others that mention the person. Each letter counts
 * once, whatever roles and however many entries name the person in it.
 * @param {Array} letters
 * @param {function(Object): string} [keyOf] - key of a mention within the holding (mentionKeyIn)
 * @returns {Map<string, {key: string, person: Object, sent: number, received: number, letters: number, mentions: number}>}
 */
export function personCounts(letters, keyOf = personKey) {
    const counts = new Map();
    const entryOf = (key, person) => {
        if (!counts.has(key)) counts.set(key, { key, person, sent: 0, received: 0, letters: 0, mentions: 0 });
        return counts.get(key);
    };
    // Correspondents first, so an entry holds the person as the letter names it and not the mention
    for (const letter of letters) {
        for (const [key, person] of namedPersons(letter, letterSenders)) entryOf(key, person).sent++;
        for (const [key, person] of namedPersons(letter, letterRecipients)) entryOf(key, person).received++;
        for (const [key, person] of namedPersons(letter)) entryOf(key, person).letters++;
    }
    for (const letter of letters) {
        const mentions = letter.mentions?.persons || [];
        if (!mentions.length) continue;
        const parties = letterParties(letter);
        const named = new Map(mentions.filter(p => !isUnnamedPerson(p)).map(p => [keyOf(p), p]));
        for (const [key, person] of named) if (key && !parties.has(key)) entryOf(key, person).mentions++;
    }
    return counts;
}

/**
 * Persons whom letters mention and who wrote and received none, with the letters that mention them.
 * A mention may carry an id while the letters name the same correspondent without one; within one
 * holding the identical name joins the two, so that person is no only-mentioned one.
 * @param {Array} letters
 * @returns {Map<string, {key: string, person: Object, letters: number}>}
 */
export function onlyMentioned(letters) {
    const own = new Set(letters.flatMap(letter => [...letterSenders(letter), ...letterRecipients(letter)]).map(personKey));
    const keyOf = mentionKeyIn(letters);
    const result = new Map();
    for (const letter of letters) {
        const keys = new Set();
        for (const person of letter.mentions?.persons || []) {
            const key = keyOf(person);
            if (!key || isUnnamedPerson(person) || keys.has(key) || own.has(key)) continue;
            keys.add(key);
            const entry = result.get(key);
            if (entry) entry.letters++;
            else result.set(key, { key, person, letters: 1 });
        }
    }
    return result;
}

export function fieldCertainties(letter) {
    const groups = {
        sender: letterSenders(letter), recipient: letterRecipients(letter),
        place_sent: [letter.place_sent], placeAlternatives: letter.placeAlternatives || [],
        places_received: letter.places_received || []
    };
    return Object.entries(groups).flatMap(([field, entries]) => entries.flatMap((entry, index) =>
        entry?.cert ? [{ field, index, name: entry.name, cert: entry.cert }] : []));
}

/**
 * Key of a place in the place index and basket: GeoNames id, else name
 * @param {{geonames_id?: string, name?: string}|null} place
 * @returns {string|null}
 */
export function placeKey(place) {
    return place?.geonames_id || place?.name || null;
}

// The classic explorer uses the same key for a matrix row, a network node and its filter.
export function subjectKey(subject) {
    return subject.uri || subject.id || subject.label;
}

export function subjectsByKey(letter) {
    const subjects = new Map();
    for (const subject of letter.mentions?.subjects || []) {
        const key = subjectKey(subject);
        if (key && !subjects.has(key)) subjects.set(key, subject);
    }
    return subjects;
}

// Names a source writes for an unknown place, such as the HSA placeholder "Unbekannt"
const UNKNOWN_PLACE_PATTERNS = [
    /^(Ort )?unbekannt$/i,
    /^Unknown$/i,
    /^\[?ohne Ort\]?$/i,
    // "Ort nicht ermittelt" in the letters to Goethe
    /^Ort n\. ?e\.$/i,
    // "o. O." and "s. l." (sine loco), as editions abbreviate it
    /^\[?(o\.\s*O|s\.\s*l)\.\??\]?$/i,
    /^\[?\?\]?$/
];

/**
 * Whether a place name is a placeholder for an unknown place
 * @param {string|null} name
 * @returns {boolean}
 */
export function isUnknownPlaceName(name) {
    const trimmed = (name || '').trim();
    return UNKNOWN_PLACE_PATTERNS.some(p => p.test(trimmed));
}

/**
 * Coordinates of a place, from the letter, else from its entry in the place index. Strings count as
 * numbers, zero is a coordinate, and a value outside the globe is none.
 * @param {Object|null} place
 * @param {Object} [placesIndex] - dataIndices.places, keyed with placeKey
 * @returns {{lat: number, lon: number}|null}
 */
export function placeCoordinates(place, placesIndex = {}) {
    for (const source of [place, placesIndex[placeKey(place)]]) {
        const lat = parseFloat(source?.lat);
        const lon = parseFloat(source?.lon);
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
    }
    return null;
}

/**
 * Whether a sending place counts as a place: it has a GeoNames id, or a name that is no
 * placeholder for an unknown place. Every view that counts or lists places uses it, so the HSA
 * letters from "Unbekannt" do not add a place.
 * @param {{geonames_id?: string, name?: string}|null} place
 * @returns {boolean}
 */
export function isKnownPlace(place) {
    if (place?.geonames_id) return true;
    return Boolean(place?.name) && !isUnknownPlaceName(place.name);
}

/**
 * Authority system and id of a person from a letter, an index entry or a mention. The parser
 * and correspSearch store `id` and `authority`, the preprocessed HSA index stores `viaf`.
 * @param {{id?: string, authority?: string, viaf?: string}|null} person
 * @returns {{authority: string, id: string}|null} - null without both system and id
 */
export function personAuthority(person) {
    const id = person?.viaf || person?.id || null;
    const authority = person?.authority || (person?.viaf ? 'viaf' : null);
    return id && authority ? { authority, id } : null;
}

/**
 * Letter ID without the URL prefix of the edition
 * @param {string|null} id
 * @returns {string|null}
 */
export function cleanId(id) {
    if (!id) return null;
    const match = id.match(/[#/]([^#/]+)$/);
    return match ? match[1] : id;
}

/**
 * Person, place, language and subject indices of a letter list, shared by the CMIF parser and
 * the correspSearch loader. Persons and places are keyed with personKey and placeKey (ADR-001).
 * @param {Array} letters
 * @returns {{persons: Object, places: Object, subjects: Object, languages: Object}}
 */
export function buildIndices(letters) {
    const persons = {};
    const places = {};
    const subjects = {};
    const languages = {};

    // letter_count is the number of letters a person is on: a letter that names the same person
    // as sender and recipient counts once, while as_sender and as_recipient count each role
    for (const letter of letters) {
        for (const [key, person] of letterParties(letter)) {
            persons[key] ??= { name: person.name, id: person.id || null, authority: person.authority || null, letter_count: 0, as_sender: 0, as_recipient: 0, ...(person.isOrganization && { isOrganization: true }) };
            persons[key].letter_count++;
        }
        for (const key of personsByKey(letterSenders(letter)).keys()) persons[key].as_sender++;
        for (const key of personsByKey(letterRecipients(letter)).keys()) persons[key].as_recipient++;

        const placeId = placeKey(letter.place_sent);
        if (placeId) {
            places[placeId] ??= { name: letter.place_sent.name, geonames_id: letter.place_sent.geonames_id || null, lat: letter.place_sent.lat, lon: letter.place_sent.lon, letter_count: 0 };
            places[placeId].letter_count++;
        }

        const code = letter.language?.code;
        if (code) {
            languages[code] ??= { code, label: letter.language.label, letter_count: 0 };
            languages[code].letter_count++;
        }

        for (const [key, subject] of subjectsByKey(letter)) {
            subjects[key] ??= { label: subject.label, uri: subject.uri, category: subject.category, letter_count: 0 };
            subjects[key].letter_count++;
        }
    }

    return { persons, places, subjects, languages };
}

