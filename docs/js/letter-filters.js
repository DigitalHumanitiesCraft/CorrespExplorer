import { LETTER_FEATURES, NO_LANGUAGE } from './constants.js';
import { axisYear, isOffYearAxis, letterRecipients, letterSenders, letterParties, personKey, placeKey, placeCoordinates, subjectKey as topicKey } from './utils.js';

export const normalizePlaceKey = key => key?.replace(/^name:/, '') || null;
const contains = (people, key) => people?.some(person => personKey(person) === key);

export function isLetterBetween(letter, first, second) {
    const senders = letterSenders(letter);
    const recipients = letterRecipients(letter);
    return (contains(senders, first) && contains(recipients, second)) ||
        (contains(senders, second) && contains(recipients, first));
}

export function matchesLetterFilters(letter, filters) {
    const { temporal, year, day, languages, person, partner,
        mention, mentionKey = personKey, subject, subjectKey = topicKey, place, receiving, quality, features } = filters;

    if (temporal?.undated) {
        if (!isOffYearAxis(letter)) return false;
    } else if (temporal) {
        const includeSpans = temporal.includeSpans ?? (temporal.min !== temporal.max);
        const datedYear = axisYear(letter, { includeSpans });
        if (datedYear === null || datedYear < temporal.min || datedYear > temporal.max) return false;
    }
    if (year != null && axisYear(letter) !== year) return false;
    if (day && (letter.datePrecision !== 'day' || letter.date !== day)) return false;
    if (languages && !languages.includes(letter.language?.code || NO_LANGUAGE)) return false;

    if (person && partner) {
        if (!isLetterBetween(letter, person, partner)) return false;
    } else if (person && !letterParties(letter).has(person)) {
        return false;
    }
    // A correspondent without id is keyed by name, while a mention of that person may carry an id;
    // mentionKey joins the two within one holding (mentionKeyIn)
    if (mention && !letter.mentions?.persons?.some(p => mentionKey(p) === mention)) return false;
    if (subject && !letter.mentions?.subjects?.some(topic => subjectKey(topic) === subject)) return false;
    if (place && placeKey(letter.place_sent) !== place) return false;
    if (receiving && !letter.places_received?.some(location => placeKey(location) === receiving)) return false;

    if (quality?.preciseDates && (letter.datePrecision !== 'day' || letter.dateImplausible)) return false;
    if (quality?.knownPersons && !(letter.sender && letter.recipient && [...letterSenders(letter), ...letterRecipients(letter)].every(p => p.id))) return false;
    if (quality?.locatedPlaces && !placeCoordinates(letter.place_sent)) return false;
    return !features?.length || features.every(key => LETTER_FEATURES.find(feature => feature.key === key)?.test(letter));
}
