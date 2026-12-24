// Formatters - Display formatting for dates, persons, places with uncertainty

import { escapeHtml } from './utils.js';

// Css class helpers

/**
 * Get CSS class for date precision
 * @param {string} precision - day, month, year, range, unknown
 * @param {string} certainty - high, medium, low
 * @returns {string} CSS classes
 */
export function getDatePrecisionClass(precision, certainty) {
    const classes = [];
    if (precision === 'month' || precision === 'year') {
        classes.push('date-imprecise');
    } else if (precision === 'range') {
        classes.push('date-range');
    } else if (precision === 'unknown') {
        classes.push('date-unknown');
    }
    if (certainty === 'low') {
        classes.push('date-uncertain');
    }
    return classes.join(' ');
}

/**
 * Get CSS class for person precision
 * @param {string} precision - identified, named, partial, unknown
 * @returns {string} CSS class
 */
export function getPersonPrecisionClass(precision) {
    if (precision === 'unknown') return 'person-unknown';
    if (precision === 'partial') return 'person-partial';
    if (precision === 'named') return 'person-named';
    return '';
}

/**
 * Get CSS class for place precision
 * @param {string} precision - exact, region, unknown
 * @returns {string} CSS class
 */
export function getPlacePrecisionClass(precision) {
    if (precision === 'unknown') return 'place-unknown';
    if (precision === 'region') return 'place-region';
    return '';
}

// Name formatters

// A count in German digit grouping, "11.576"
export const formatNumber = n => n.toLocaleString('de-DE');

// A count with its noun, the singular for one: "1 Brief", "11.576 Briefe"
export const plural = (n, one, many) => `${formatNumber(n)} ${n === 1 ? one : many}`;

/** Last line of a ranking of persons that leaves out placeholders such as "N. N." */
export const unnamedNote = (n, role = 'ungenannter Person') => `dazu ${plural(n, 'Brief', 'Briefe')} mit ${role}`;

/**
 * Format person name with uncertainty indicator
 * @param {string} name - Person name
 * @param {string} precision - identified, named, partial, unknown
 * @returns {string} HTML string
 */
export function formatPersonName(name, precision) {
    if (!name) return '<span class="person-unknown">[Unbekannt]</span>';
    if (precision === 'unknown') {
        return `<span class="person-unknown">[${escapeHtml(name)}]</span>`;
    }
    if (precision === 'partial') {
        return `<span class="person-partial">${escapeHtml(name)}</span>`;
    }
    if (precision === 'named') {
        return `<span class="person-named">${escapeHtml(name)}</span>`;
    }
    return escapeHtml(name);
}

/**
 * Format place name with uncertainty indicator
 * @param {string} name - Place name
 * @param {string} precision - exact, region, unknown
 * @returns {string} HTML string
 */
export function formatPlaceName(name, precision, inferred = false) {
    if (!name) return '';
    // An inferred place keeps the editorial brackets; it is never shown like a place read from the letter
    if (inferred && precision !== 'unknown') {
        return `<span class="place-inferred" title="Ort von der Edition erschlossen">[${escapeHtml(name)}]</span>`;
    }
    if (precision === 'unknown') {
        return `<span class="place-unknown">${escapeHtml(name)} <i class="fas fa-question-circle" title="Unbekannter Ort"></i></span>`;
    }
    // A place known only by name is no uncertain place; it merely cannot stand on the map
    if (precision === 'region') {
        return `<span class="place-region" title="Ohne GeoNames-ID, nicht auf der Karte">${escapeHtml(name)}</span>`;
    }
    return escapeHtml(name);
}

// Date formatters

// German month names for date formatting
const MONTH_NAMES = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

// Text lookup can match the source wording without changing the date used for filtering.
export function dateSearchTerms(letter) {
    return [letter.dateText, letter.dateWording, letter.date, formatSingleDate(letter.date),
        letter.dateTo, formatSingleDate(letter.dateTo)];
}

/**
 * Format a single date string to readable format
 * @param {string} dateStr - Date string (YYYY, YYYY-MM, or YYYY-MM-DD)
 * @returns {string} Formatted date
 */
export function formatSingleDate(dateStr) {
    if (!dateStr) return '';

    // Handle different date formats
    if (dateStr.length === 4) {
        // Just year: YYYY
        return dateStr;
    } else if (dateStr.length === 7) {
        // Year and month: YYYY-MM
        const [year, month] = dateStr.split('-');
        return `${MONTH_NAMES[parseInt(month) - 1]} ${year}`;
    } else if (dateStr.length === 10) {
        // Full date: YYYY-MM-DD
        const [year, month, day] = dateStr.split('-');
        return `${parseInt(day)}.${parseInt(month)}.${year}`;
    }
    return dateStr;
}

/**
 * Another letter under the same shelfmark as the views name it (parser field sharedSignature):
 * "Brief vom 20.2.2019"; a date the source gives only in words stands in quotation marks
 * @param {{id: string, date: string|null}} entry
 * @returns {string} plain text, to be escaped by the caller
 */
export function sharedLetterLabel(entry) {
    const date = entry?.date;
    if (!date) return 'Brief ohne Datum';
    return /^\d{4}(-\d{2}){0,2}$/.test(date) ? `Brief vom ${formatSingleDate(date)}` : `Brief „${date}“`;
}

/**
 * Format date with precision indicator (icons for imprecise dates)
 * @param {Object} letter - Letter object with date, dateTo, datePrecision, dateCertainty
 * @returns {string} HTML string with date and optional icon
 */
export function formatDateWithPrecision(letter) {
    if (!letter.date) {
        // The source wrote a date that no machine-readable value stands for
        if (letter.dateText) {
            return `<span class="date-text" title="Datum nur als Text überliefert, nicht auf der Zeitachse">${escapeHtml(letter.dateText)}</span>`;
        }
        return '<span class="date-unknown"><i class="fas fa-question" title="Datum unbekannt"></i> unbekannt</span>';
    }

    // A year far outside the dataset is shown as the source gives it and named as implausible
    if (letter.dateImplausible) {
        return `<span class="date-implausible" title="Jahr liegt weit außerhalb des Bestands, vermutlich ein Fehler der Quelle. Nicht auf der Zeitachse">${escapeHtml(formatSingleDate(letter.date))} <span class="date-flag">unplausibel</span></span>`;
    }

    // The source gives one bound and no date
    if (letter.dateBound) {
        const word = letter.dateBound === 'notAfter' ? 'nicht nach' : 'nicht vor';
        return `<span class="date-text" title="Die Quelle nennt nur eine Grenze. Nicht auf der Zeitachse">${word} ${escapeHtml(formatSingleDate(letter.date))}</span>`;
    }

    const date = letter.date;
    const precision = letter.datePrecision;
    const certainty = letter.dateCertainty;

    let formattedDate;
    let icon = '';
    let tooltip = '';

    // Format based on precision
    if (precision === 'year') {
        formattedDate = date;
        icon = '<i class="fas fa-calendar-alt date-precision-icon" title="Nur Jahr bekannt"></i>';
        tooltip = 'Nur Jahr bekannt';
    } else if (precision === 'month') {
        // YYYY-MM -> "Mon YYYY"
        const [year, month] = date.split('-');
        formattedDate = `${MONTH_NAMES[parseInt(month) - 1]} ${year}`;
        icon = '<i class="fas fa-calendar-alt date-precision-icon" title="Nur Monat bekannt"></i>';
        tooltip = 'Nur Monat bekannt';
    } else if (precision === 'range' && letter.dateTo) {
        // Format range dates nicely
        const fromFormatted = formatSingleDate(date);
        const toFormatted = formatSingleDate(letter.dateTo);
        formattedDate = `${fromFormatted} – ${toFormatted}`;
        icon = '<i class="fas fa-arrows-alt-h date-range-icon" title="Zeitraum (notBefore/notAfter)"></i>';
        tooltip = 'Zeitraum: Brief wurde zwischen diesen Daten verfasst';
    } else {
        formattedDate = formatSingleDate(date);
    }

    // Add uncertainty marker with tooltip for cert="low"
    if (certainty === 'low') {
        icon = '<i class="fas fa-question-circle date-uncertain-icon" title="Unsichere Datierung (cert=low)"></i>';
        tooltip = 'Unsichere Datierung: Die Quelle markiert dieses Datum als unsicher';
    }

    // Build final output with icon prefix for imprecise dates
    // Date strings come verbatim from CMIF attributes, so the result is escaped
    // An inferred date keeps the editorial brackets, whatever its precision
    const text = letter.dateInferred ? `[${escapeHtml(formattedDate)}]` : escapeHtml(formattedDate);
    if (letter.dateInferred) {
        tooltip = tooltip ? `${tooltip}. Datum von der Edition erschlossen` : 'Datum von der Edition erschlossen';
    }
    // A title is not shown on touch screens, so an uncertain date also carries a visible word.
    const flag = certainty === 'low' ? ' <span class="date-flag">unsicher</span>' : '';
    if (icon || letter.dateInferred) {
        return `<span class="date-with-precision${letter.dateInferred ? ' date-inferred' : ''}${certainty === 'low' ? ' date-uncertain' : ''}" title="${tooltip}">${icon} ${text}${flag}</span>`;
    }
    return text;
}

// Initials

/**
 * Get initials for person, handling unknown persons
 * @param {string} name - Person name
 * @param {string} precision - identified, named, partial, unknown
 * @returns {string} Initials (1-2 characters)
 */
export function getPersonInitials(name, precision) {
    if (precision === 'unknown' || !name) return '?';

    // Handle partial names like "Rozario, [NN] de"
    const cleanName = name.replace(/\[NN\]|\[N\.N\.\]|\[\?\]/gi, '').trim();
    const parts = cleanName.split(/[\s,]+/).filter(p => p.length > 0);

    if (parts.length === 0) return '?';

    const initials = parts
        .map(n => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    // Add ? for partial names
    if (precision === 'partial') {
        return initials.length === 1 ? initials + '?' : initials[0] + '?';
    }

    return initials || '?';
}
