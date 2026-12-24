// Correspondents view: the persons of the filtered letters as a list with search, order and kind,
// and the person dialog with the facts of the dataset and Wikidata on request (ADR-006).

import { addEntityToBasket, isInBasket } from '../basket.js';
import { enrichPerson, formatLifeDates, formatPlaces, buildExternalLinks } from '../wikidata-enrichment.js';
import { debounce, escapeHtml, safeUrl, openModal, closeModal, showToast, personKey, mentionKeyIn, personCounts, personAuthority, letterSenders, letterRecipients, letterParties, lettersWithUnnamed, isUnnamedPerson, isKnownPlace, axisYear, foldText, nameMatches, findCorrespondent } from '../utils.js';
import { getPersonPrecisionClass, unnamedNote } from '../formatters.js';
import { elements } from '../dom-cache.js';
import { authorityUrl, buildCorrespSearchUrl, detailRow, toggleBasketButton } from './view-support.js';
import { dominantLanguages, languageColor, languageName } from '../selection-ui.js';
import { NO_LANGUAGE } from '../constants.js';
import { state } from '../state-manager.js';
import { openLetterEvidence } from './letters-drawer.js';
import { renderPersonProfile, clearPersonProfile } from './person-profile.js';

let deps = {};
let personsSortOrder = 'letters-desc';
let personsSearchTerm = '';
let personsKind = 'all';
let markedPersons = [];
let profiledPerson = null;
// Search, kind and order of the whole list, kept while a profile narrows the list to its correspondents
let wholeList = { term: '', kind: 'all', sort: 'letters-desc' };
let comparisonHolding;
let mentionedShown = 0;

/** The order of the whole list, for the address; the list below a profile has one of its own */
export const personSort = () => (profiledPerson ? wholeList.sort : personsSortOrder);

export function restorePersonSort(value) {
    const order = /^(letters|name)-(asc|desc)$|^(mentions|share)-desc$/.test(value) ? value : 'letters-desc';
    if (profiledPerson) wholeList.sort = order;
    else personsSortOrder = order;
}

/** Persons of the last drawn list whom letters only mention, for the title of the view */
export const mentionedCount = () => mentionedShown;

/**
 * @param {Object} dependencies
 * @param {Function} dependencies.getFilteredLetters
 * @param {Function} dependencies.getAllLetters
 * @param {Function} dependencies.getDataIndices
 * @param {Function} dependencies.showLettersOfPerson - sets the person filter and opens the letter list
 * @param {Function} dependencies.openPerson - sets the person filter, which opens the profile here
 * @param {Function} dependencies.clearPerson - releases the person filter, back to the whole list
 * @param {Function} dependencies.hasMentions - whether any letter of the holding records mentions
 * @param {Function} dependencies.onSortChange - called when the reader changes the order
 * @param {Function} dependencies.renderLanguageKey - draws the shared language key into a host
 */
export function initPersonsView(dependencies) {
    deps = dependencies;
    const searchInput = elements.personSearch;
    const sortSelect = elements.personSort;

    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            personsSearchTerm = foldText(e.target.value);
            renderPersonsList();
        }, 300));
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            personsSortOrder = e.target.value;
            renderPersonsList();
            deps.onSortChange();
        });
    }

    const kindSelect = document.getElementById('person-kind');
    if (kindSelect) {
        kindSelect.addEventListener('change', (e) => {
            personsKind = e.target.value;
            renderPersonsList();
        });
    }
}

export function renderPersonsList() {
    const container = elements.personsList;
    if (!container) return;

    const filtered = deps.getFilteredLetters();
    const keyOf = mentionKeyIn(state.getAllLetters());
    // Persons of the filtered letters, keyed with personKey (ADR-001), those with letters of their own
    // apart from those whom these letters only mention
    const personsMap = {};
    const onlyNamed = [];
    for (const { key, person, sent, received, letters, mentions } of personCounts(filtered, keyOf).values()) {
        // The source gives an authority id without a name
        const entry = { key, name: person.name || `Ohne Namen (${key})`, id: person.id, letters, mentions };
        if (!letters) {
            onlyNamed.push(entry);
            continue;
        }
        personsMap[key] = {
            ...entry, sent, received, authority: person.authority, precision: person.precision,
            isOrganization: Boolean(person.isOrganization)
        };
    }
    // Each person in the colour of the most frequent language of their letters, as in the circle,
    // explained by the shared key above the list (rules 2 and 5)
    deps.renderLanguageKey?.(document.getElementById('persons-key'));
    const languageOf = dominantLanguages(filtered, letter => [...letterParties(letter).keys()]);

    const holding = deps.getAllLetters();
    if (comparisonHolding !== holding) {
        markedPersons = [];
        comparisonHolding = holding;
    }
    let persons = Object.values(personsMap);
    const topicShare = Boolean(state.filters.subject);
    if (topicShare) addTopicShare(persons, { ...state.filters, subject: null });
    // A chosen person opens as profile; the list below it then names that person's correspondents
    // A person stays open when the other filters leave no letter of the own exchange, because letters
    // of others may still mention that person
    const chosenKey = state.filters.person;
    const mentioned = state.getOnlyMentioned().get(chosenKey);
    const known = chosenKey && (mentioned?.person || personsMap[chosenKey] || findCorrespondent(chosenKey, holding));
    const chosen = known ? { key: chosenKey, name: known.name || `Ohne Namen (${chosenKey})`, id: known.id, onlyMentioned: Boolean(mentioned) } : null;
    const profile = document.getElementById('person-profile');
    const view = document.getElementById('persons-view');
    view?.classList.toggle('has-profile', Boolean(chosen));
    if (profile) {
        profile.hidden = !chosen;
        if (profiledPerson !== (chosen?.key || null)) {
            // The list below a profile is another list than the whole one: neither the search term nor
            // a comparison mark set in one may go on working unseen in the other
            const term = elements.personSearch?.value || '';
            if (!profiledPerson) wholeList = { term, kind: personsKind, sort: personsSortOrder };
            const next = chosen ? { term: '', kind: 'all', sort: 'letters-desc' } : wholeList;
            if (elements.personSearch) elements.personSearch.value = next.term;
            personsSearchTerm = foldText(next.term);
            personsKind = next.kind;
            personsSortOrder = next.sort;
            markedPersons = [];
            profiledPerson = chosen?.key || null;
        }
        if (chosen) {
            renderPersonHead(chosen);
            renderPersonProfile(document.getElementById('person-profile-figure'), {
                key: chosen.key, name: chosen.name, hasId: Boolean(chosen.id), onlyMentioned: chosen.onlyMentioned
            }, { mentionSelection: deps.mentionSelection, openPerson: deps.openPerson });
            persons = persons.filter(p => p.key !== chosen.key);
        } else {
            clearPersonProfile(document.getElementById('person-profile-figure'));
            document.getElementById('person-profile-actions')?.replaceChildren();
        }
    }
    // The list of everyone also holds the persons whom these letters mention and who wrote and
    // received none of them; below a profile the list stays with that person's correspondents
    mentionedShown = chosen ? 0 : onlyNamed.length;
    // Among the letters of one person a mention says nothing about that person's correspondents
    const countsMentions = !chosen && deps.hasMentions();
    if (!chosen) {
        const only = state.getOnlyMentioned();
        // Under a filter a correspondent may be mentioned where no own letter is left
        persons.push(...onlyNamed.map(p => ({ ...p, onlyMentioned: true, writesElsewhere: !only.has(p.key) })));
    }
    offerSort('share-desc', 'Anteil des Themas', topicShare);
    offerSort('mentions-desc', 'Erwähnungen (absteigend)', countsMentions);
    if (elements.personSort) elements.personSort.value = personsSortOrder;
    markedPersons = markedPersons.filter(key => personsMap[key]);
    const centre = deps.getComparisonCentre();
    // One correspondent is already named by the letters; a list of one adds nothing. The profile of a
    // person only mentioned names those who mention that person itself
    view?.classList.toggle('has-few-correspondents', Boolean(chosen) && (persons.length < 2 || chosen.onlyMentioned));

    // The kind filter offers only kinds the list holds, each with its count
    const kinds = {
        all: { label: 'Alle', test: () => true },
        letters: { label: 'Mit Briefen', test: p => !p.onlyMentioned },
        mentioned: { label: deps.hasActiveFilter() ? 'In dieser Auswahl nur erwähnt' : 'Nur erwähnt', test: p => p.onlyMentioned },
        identified: { label: 'Mit Briefen und Normdatensatz', test: p => !p.onlyMentioned && Boolean(p.id) },
        named: { label: 'Mit Briefen, ohne Normdatensatz', test: p => !p.onlyMentioned && !p.id },
        organizations: { label: 'Körperschaften', test: p => p.isOrganization }
    };
    const kindSelect = document.getElementById('person-kind');
    if (kindSelect) {
        const options = Object.entries(kinds)
            .map(([key, kind]) => [key, kind.label, persons.filter(kind.test).length])
            .filter(([key, , count]) => key === 'all' || (count > 0 && count < persons.length));
        if (!options.some(([key]) => key === personsKind)) personsKind = 'all';
        kindSelect.innerHTML = options.map(([key, label, count]) =>
            `<option value="${key}" ${key === personsKind ? 'selected' : ''}>${label} (${count.toLocaleString('de-DE')})</option>`).join('');
        kindSelect.closest('.list-sort')?.classList.toggle('hidden', options.length < 2);
    }
    persons = persons.filter(kinds[personsKind].test);

    if (personsSearchTerm) {
        persons = persons.filter(p => nameMatches(p.name, personsSearchTerm));
    }

    persons.sort((a, b) => {
        const totalA = a.letters;
        const totalB = b.letters;
        // By number, persons without own letters follow those with letters, ordered by their mentions
        if (personsSortOrder.startsWith('letters') && (a.onlyMentioned || b.onlyMentioned)) {
            if (!a.onlyMentioned) return -1;
            if (!b.onlyMentioned) return 1;
            return personsSortOrder === 'letters-asc' ? a.mentions - b.mentions : b.mentions - a.mentions;
        }

        switch (personsSortOrder) {
            case 'mentions-desc': return b.mentions - a.mentions || totalB - totalA || a.name.localeCompare(b.name);
            case 'share-desc': return (b.share ?? -1) - (a.share ?? -1) || totalB - totalA;
            case 'letters-desc': return totalB - totalA;
            case 'letters-asc': return totalA - totalB;
            case 'name-asc': return a.name.localeCompare(b.name);
            case 'name-desc': return b.name.localeCompare(a.name);
            default: return 0;
        }
    });

    if (persons.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users" aria-hidden="true"></i>
                <p>${notInSelection(personsSearchTerm, filtered) || 'Keine Person gefunden'}</p>
            </div>
        `;
        return;
    }

    let enrichmentData = {};
    try {
        enrichmentData = JSON.parse(sessionStorage.getItem('person-enrichment') || '{}') || {};
    } catch {
        // Unreadable enrichment cache: the list shows no Wikidata markers
    }

    // The card is no button: filtering, basket, details and correspSearch are separate controls
    container.innerHTML = persons.map(person => {
        if (person.onlyMentioned) return mentionedCard(person);
        const share = person.allLetters
            ? `<span class="person-share">${person.letters.toLocaleString('de-DE')} von ${person.allLetters.toLocaleString('de-DE')} ${person.allLetters === 1 ? 'Brief' : 'Briefen'} zum Thema, ${formatShare(person.share)}${person.withoutTopics ? ` der ${(person.allLetters - person.withoutTopics).toLocaleString('de-DE')} mit Themenangabe` : ''}</span>` : '';
        const inBasket = isInBasket('persons', person.key);
        const precisionClass = getPersonPrecisionClass(person.precision);
        const hasWikidataEnrichment = enrichmentData[person.key]?.source === 'wikidata';
        const name = escapeHtml(person.name);
        const language = languageOf.get(person.key);
        const swatch = language && language !== NO_LANGUAGE
            ? `<span class="lang-swatch" style="background: ${languageColor(language)}" title="Häufigste Sprache: ${escapeHtml(languageName(language))}" aria-hidden="true"></span><span class="visually-hidden">Häufigste Sprache: ${escapeHtml(languageName(language))}</span>`
            : '';

        const wikidataIndicator = hasWikidataEnrichment ? `
            <span class="wikidata-indicator" title="Wikidata-Anreicherung" role="img" aria-label="Wikidata-Anreicherung">
                <svg viewBox="0 0 30 20" width="14" height="10" aria-hidden="true">
                    <rect fill="#990000" width="6" height="20"/>
                    <rect fill="#339966" x="8" width="6" height="20"/>
                    <rect fill="#006699" x="16" width="6" height="20"/>
                </svg>
            </span>
        ` : '';

        return `
            <div class="person-card ${precisionClass}" data-id="${escapeHtml(person.key)}" data-name="${name}">
                <div class="person-info">
                    <div class="person-name" title="${name}">${swatch}<button type="button" class="person-filter-btn" data-id="${escapeHtml(person.key)}" title="${name} öffnen">${name}</button>${wikidataIndicator}</div>
                    <div class="person-stats">
                        <span>${person.sent.toLocaleString('de-DE')} gesendet, ${person.received.toLocaleString('de-DE')} empfangen</span>
                        ${countsMentions && person.mentions ? `<span class="person-mentions">in ${person.mentions.toLocaleString('de-DE')} ${person.mentions === 1 ? 'anderen Brief' : 'anderen Briefen'} erwähnt</span>` : ''}
                        ${share}
                        ${person.isOrganization ? '<span class="person-kind">Körperschaft</span>' : ''}
                        ${!person.id && person.precision !== 'unknown' ? '<span class="person-kind">ohne Normdatensatz</span>' : ''}
                    </div>
                </div>
                <div class="person-actions">
                    ${centre && person.key !== centre.id ? `<input type="checkbox" class="compare-person" aria-label="${name} zum Briefwechselvergleich auswählen" title="Für Briefwechselvergleich auswählen" ${markedPersons.includes(person.key) ? 'checked' : ''}>` : ''}
                    <button type="button" class="btn-person-basket ${inBasket ? 'in-basket' : ''}" data-person-id="${escapeHtml(person.key)}"
                            title="${inBasket ? 'Aus Korb entfernen' : 'Zum Korb hinzufügen'}" aria-label="${name} im Wissenskorb" aria-pressed="${inBasket}">
                        <i class="fas fa-star" aria-hidden="true"></i>
                    </button>
                    <button type="button" class="btn-person-info" data-person-id="${escapeHtml(person.key)}"
                            title="Details anzeigen" aria-label="Details zu ${name}">
                        <i class="fas fa-info-circle" aria-hidden="true"></i>
                    </button>
                    ${countFigure(person)}
                </div>
            </div>
        `;
    }).join('');

    // A placeholder is no person of the list; its letters are named once at the end and open there
    const unnamed = chosen || personsSearchTerm ? [] : lettersWithUnnamed(filtered);
    if (unnamed.length) {
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'view-header__link';
        more.textContent = unnamedNote(unnamed.length);
        more.addEventListener('click', () => openLetterEvidence('Briefe mit ungenannter Person', unnamed));
        container.append(more);
    }

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'comparison-quick-btn';
    container.prepend(action);
    const syncComparison = () => {
        action.hidden = !markedPersons.length;
        action.disabled = markedPersons.length < 2;
        action.textContent = ['', 'Noch einen Briefwechsel ankreuzen', 'Zwei Briefwechsel vergleichen', 'Drei Briefwechsel vergleichen'][markedPersons.length];
        for (const input of container.querySelectorAll('.compare-person')) {
            input.disabled = markedPersons.length === MOST_COMPARED && !input.checked;
            input.title = input.disabled ? 'Höchstens drei Briefwechsel lassen sich vergleichen' : 'Für Briefwechselvergleich auswählen';
        }
    };
    action.onclick = () => {
        if (markedPersons.length >= 2) deps.comparePersons(...markedPersons.map(key => ({id: key, name: personsMap[key].name})));
    };
    for (const input of container.querySelectorAll('.compare-person')) {
        input.onchange = () => {
            const key = input.closest('.person-card').dataset.id;
            markedPersons = input.checked ? [...markedPersons, key] : markedPersons.filter(id => id !== key);
            syncComparison();
            if (markedPersons.length) {
                input.closest('.person-card').after(action);
                if (input.checked && markedPersons.length === 2) action.focus();
            }
        };
    }
    syncComparison();

    const filterTo = (personId) => {
        if (personId) deps.openPerson(personId);
    };

    // The name button is the keyboard control; a click on the card surface does the same
    container.querySelectorAll('.person-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('a, button, input')) return;
            filterTo(card.dataset.id);
        });
    });
    container.querySelectorAll('.person-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => filterTo(btn.dataset.id));
    });

    container.querySelectorAll('.btn-person-info').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (btn.dataset.personId) showPersonDetail(btn.dataset.personId);
        });
    });

    container.querySelectorAll('.btn-person-basket').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (btn.dataset.personId) toggleBasketButton(btn, 'persons', btn.dataset.personId);
        });
    });
}

export const formatShare = share => `${(share * 100).toLocaleString('de-DE', { maximumFractionDigits: share < 0.1 ? 1 : 0 })} %`;

/**
 * Beside the letters with the chosen topic the letters of the same person without that filter, and
 * the share among those with any topic: a letter without topics says nothing about its subject
 */
function addTopicShare(persons, filters) {
    const totals = topicTotals(state.filterLetters(filters));
    for (const person of persons) {
        const { all, bare } = totals.get(person.key) || { all: person.letters, bare: 0 };
        Object.assign(person, { allLetters: all, withoutTopics: bare, share: person.letters / (all - bare) });
    }
}

// Persons the comparison draws at once
const MOST_COMPARED = 3;

// A person without letters in the chosen years exists all the same; „nicht gefunden“ would send the
// reader looking for another spelling
function notInSelection(term, filtered) {
    const all = state.getAllLetters();
    if (!term || filtered.length === all.length) return '';
    const found = new Map();
    for (const letter of all) {
        for (const [key, person] of letterParties(letter)) {
            if (!nameMatches(person.name, term)) continue;
            const entry = found.get(key) || { name: person.name, letters: 0 };
            entry.letters++;
            found.set(key, entry);
        }
    }
    const first = [...found.values()].sort((a, b) => b.letters - a.letters).slice(0, 3);
    return first.map(p => `${escapeHtml(p.name)}: ${p.letters.toLocaleString('de-DE')} ${p.letters === 1 ? 'Brief' : 'Briefe'} im Bestand, keiner davon in dieser Auswahl`).join('<br>');
}

/** Letters per person, and how many of them have no topic recorded */
export function topicTotals(letters) {
    const totals = new Map();
    for (const letter of letters) {
        const bare = !letter.mentions?.subjects?.length;
        for (const key of letterParties(letter).keys()) {
            const entry = totals.get(key) || { all: 0, bare: 0 };
            entry.all++;
            if (bare) entry.bare++;
            totals.set(key, entry);
        }
    }
    return totals;
}

// Two orders exist only where their figures stand in the rows: the share while a topic is chosen, the
// mentions where the holding records any
function offerSort(value, label, offered) {
    const select = elements.personSort;
    if (!select) return;
    const option = select.querySelector(`option[value="${value}"]`);
    if (offered && !option) select.add(new Option(label, value), value === 'share-desc' ? 0 : 1);
    if (!offered) {
        option?.remove();
        if (personsSortOrder === value) personsSortOrder = 'letters-desc';
    }
}

// A person without own letters: the name opens the letters that mention that person. No star, because
// the basket resolves its persons from the correspondents
// The large figure of a row is the number the list is ordered by, so in the order of mentions the
// column falls from row to row
function countFigure(person) {
    const mentions = personsSortOrder === 'mentions-desc';
    const count = mentions ? person.mentions : person.letters;
    const what = `${count.toLocaleString('de-DE')} ${count === 1 ? 'Brief' : 'Briefe'}`;
    const title = !mentions ? what : `Erwähnt in ${count.toLocaleString('de-DE')} ${count === 1 ? 'anderen Brief' : 'anderen Briefen'}`;
    return `<div class="person-count" title="${title}">${count.toLocaleString('de-DE')}</div>`;
}

function mentionedCard(person) {
    const name = escapeHtml(person.name);
    const key = escapeHtml(person.key);
    return `
        <div class="person-card person-card--mentioned" data-id="${key}" data-name="${name}">
            <div class="person-info">
                <div class="person-name" title="${name}"><button type="button" class="person-filter-btn" data-id="${key}" title="${name} öffnen">${name}</button></div>
                <div class="person-stats"><span>nur erwähnt, in ${person.mentions.toLocaleString('de-DE')} ${person.mentions === 1 ? 'Brief' : 'Briefen'}${person.writesElsewhere ? ' dieser Auswahl' : ''}</span></div>
            </div>
            ${personsSortOrder === 'mentions-desc' ? `<div class="person-actions">${countFigure(person)}</div>` : ''}
        </div>`;
}

// Actions of the chosen person; the name stands in the title of the view
function renderPersonHead(person) {
    const head = document.getElementById('person-profile-actions');
    if (!head) return;
    const inBasket = isInBasket('persons', person.key);
    head.innerHTML = `
        <button type="button" class="pp-action" data-action="all"><i class="fas fa-arrow-left" aria-hidden="true"></i> Alle Personen</button>
        <button type="button" class="pp-action" data-action="info"><i class="fas fa-info-circle" aria-hidden="true"></i> Angaben zur Person</button>
        ${person.onlyMentioned ? '' : `<button type="button" class="pp-action btn-person-basket ${inBasket ? 'in-basket' : ''}" data-action="basket" aria-pressed="${inBasket}" aria-label="${escapeHtml(person.name)} im Wissenskorb" title="${inBasket ? 'Aus Korb entfernen' : 'Zum Korb hinzufügen'}"><i class="fas fa-star" aria-hidden="true"></i></button>`}`;
    head.onclick = (event) => {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        if (button.dataset.action === 'all') {
            wholeList = { ...wholeList, term: '', kind: 'all' };
            deps.clearPerson();
        }
        if (button.dataset.action === 'info') showPersonDetail(person.key);
        if (button.dataset.action === 'basket') toggleBasketButton(button, 'persons', person.key);
    };
}

/**
 * What the loaded letters say about one correspondent: counts, period, counterparts and sending
 * places, from all letters regardless of the active filter.
 */
function personFacts(key) {
    const counterparts = new Map();
    const places = new Map();
    const years = [];
    let sent = 0;
    let received = 0;
    let withoutYear = 0;
    const bump = (map, name) => { if (name) map.set(name, (map.get(name) || 0) + 1); };
    for (const letter of deps.getAllLetters()) {
        const recipients = letterRecipients(letter);
        const isSender = letterSenders(letter).some(s => personKey(s) === key);
        const isRecipient = recipients.some(r => personKey(r) === key);
        if (!isSender && !isRecipient) continue;
        const year = axisYear(letter);
        if (year !== null) years.push(year); else withoutYear++;
        if (isSender) {
            sent++;
            recipients.filter(r => !isUnnamedPerson(r)).forEach(r => bump(counterparts, r.name));
            if (isKnownPlace(letter.place_sent)) bump(places, letter.place_sent.name);
        }
        if (isRecipient) {
            received++;
            if (!isSender) letterSenders(letter).filter(s => !isUnnamedPerson(s)).forEach(s => bump(counterparts, s.name));
        }
    }
    const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
    return {
        sent, received, withoutYear,
        period: years.length ? [Math.min(...years), Math.max(...years)] : null,
        counterparts: top(counterparts, 5),
        places: top(places, 5)
    };
}

// Counts opened person dialogs, so a Wikidata answer for an earlier person is dropped
let personDetailRequest = 0;

// Show person detail modal. Wikidata is queried only on an explicit click (ADR-006),
// enrichment already consented to during upload is read from sessionStorage.
function showPersonDetail(personId) {
    // Parser indices are keyed with personKey, the HSA index with the VIAF id
    const persons = deps.getDataIndices().persons || {};
    let person = persons[personId];
    if (!person) {
        person = Object.values(persons).find(p =>
            p.viaf === personId || p.id === personId || p.name === personId
        );
    }
    // A person without an authority record is in no index; the letters still name it
    if (!person) {
        for (const letter of deps.getAllLetters()) {
            person = letterParties(letter).get(personId);
            if (person) break;
        }
    }
    person ??= state.getOnlyMentioned().get(personId)?.person;
    if (!person) return;

    const modal = elements.getById('person-modal');
    const title = elements.getById('person-modal-title');
    const body = elements.getById('person-modal-body');
    if (!modal || !body) return;

    const ref = personAuthority(person);
    const authority = ref?.authority || null;
    const authorityId = ref?.id || null;
    const canEnrich = Boolean(ref && ['gnd', 'viaf'].includes(authority));

    let cached = null;
    if (canEnrich) {
        try {
            cached = JSON.parse(sessionStorage.getItem('person-enrichment') || '{}')[authorityId] || null;
        } catch {
            // Unreadable cache: the dialog offers the explicit Wikidata request instead
        }
    }

    const request = ++personDetailRequest;
    const detail = { person, personId, authority, authorityId, canEnrich, modal, body, request };
    title.textContent = person.name;
    renderPersonDetail(detail, cached);
    openModal(modal);
}

async function loadPersonEnrichment(detail, button) {
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Lade Daten von Wikidata...';
    let enriched = null;
    let failed = false;
    try {
        enriched = await enrichPerson(detail.authority, detail.authorityId);
    } catch (error) {
        // enrichPerson throws only when the request fails; null means Wikidata has no entry
        failed = true;
        console.warn('Wikidata request failed:', error);
    }
    if (detail.request !== personDetailRequest) return;
    if (enriched) {
        renderPersonDetail(detail, enriched);
    } else {
        const status = failed
            ? 'Wikidata nicht erreichbar. Bitte später erneut versuchen.'
            : 'Kein Wikidata-Eintrag gefunden.';
        button.outerHTML = `<p class="person-enrich-status" tabindex="-1">${status}</p>`;
    }
    // The clicked button is gone after re-rendering; keep keyboard focus inside the dialog
    (detail.body.querySelector('.person-enrich-status') || detail.modal.querySelector('.modal-close'))?.focus();
}

function renderPersonDetail(detail, enriched) {
    const { person, personId, authority, authorityId, canEnrich, modal, body } = detail;

    let html = '<div class="person-detail">';

    html += '<div class="person-detail-header">';
    if (enriched?.thumbnail && safeUrl(enriched.thumbnail)) {
        html += `<img class="person-detail-image" src="${escapeHtml(safeUrl(enriched.thumbnail))}" alt="${escapeHtml(person.name)}">`;
    }
    html += '<div class="person-detail-info">';
    // The dialog title carries the name; a second heading repeats it only for a differing Wikidata name
    if (enriched?.name && enriched.name !== person.name) html += `<h3>${escapeHtml(enriched.name)}</h3>`;

    if (enriched) {
        html += `<div class="wikidata-badge" title="Daten angereichert via Wikidata">
            <svg class="wikidata-logo" viewBox="0 0 30 20" width="16" height="11" aria-hidden="true">
                <rect fill="#990000" width="6" height="20"/>
                <rect fill="#339966" x="8" width="6" height="20"/>
                <rect fill="#006699" x="16" width="6" height="20"/>
            </svg>
            <span>Wikidata</span>
        </div>`;
        if (enriched.description) {
            html += `<div class="person-description">${escapeHtml(enriched.description)}</div>`;
        }
        const lifeDates = formatLifeDates(enriched);
        const places = formatPlaces(enriched);
        if (lifeDates) {
            html += `<div class="person-life-dates"><i class="fas fa-calendar" aria-hidden="true"></i> ${escapeHtml(lifeDates)}</div>`;
        }
        if (places) {
            html += `<div class="person-places"><i class="fas fa-map-marker-alt" aria-hidden="true"></i> ${escapeHtml(places)}</div>`;
        }
        if (enriched.professions?.length > 0) {
            html += `<div class="person-professions"><i class="fas fa-briefcase" aria-hidden="true"></i> ${escapeHtml(enriched.professions.slice(0, 3).join(', '))}</div>`;
        }
    } else if (canEnrich) {
        html += `<button type="button" class="btn btn-secondary person-enrich-btn">
            <i class="fas fa-cloud-download-alt" aria-hidden="true"></i> Lebensdaten von Wikidata laden
        </button>`;
    }
    html += '</div></div>';

    // Facts from the loaded letters come first; they need no external service
    const facts = personFacts(personId);
    const listed = entries => entries.map(([name, count]) => `${escapeHtml(name)} (${count.toLocaleString('de-DE')})`).join(', ');
    html += '<div class="person-detail-section">';
    html += '<h4>Im Datensatz</h4>';
    const mentioned = state.getOnlyMentioned().get(personId);
    html += mentioned
        ? detailRow('Erwähnt', `in ${mentioned.letters.toLocaleString('de-DE')} ${mentioned.letters === 1 ? 'Brief' : 'Briefen'}, ohne eigenen Brief im Bestand`)
        : detailRow('Briefe', `${facts.sent.toLocaleString('de-DE')} gesendet, ${facts.received.toLocaleString('de-DE')} empfangen`);
    if (facts.period) {
        const span = facts.period[0] === facts.period[1] ? String(facts.period[0]) : `${facts.period[0]} bis ${facts.period[1]}`;
        html += detailRow('Zeitraum', facts.withoutYear ? `${span}, dazu ${facts.withoutYear.toLocaleString('de-DE')} ohne Jahr auf der Zeitachse` : span);
    }
    if (facts.counterparts.length) html += detailRow('Häufigste Gegenüber', listed(facts.counterparts));
    if (facts.places.length) html += detailRow('Absendeorte', listed(facts.places));
    html += detailRow('Nachweis', person.isOrganization
        ? (authorityId ? 'Körperschaft mit Normdatensatz' : 'Körperschaft ohne Normdatensatz')
        : (authorityId ? 'Person mit Normdatensatz' : 'ohne Normdatensatz, nur mit Namen verzeichnet'));
    html += '</div>';

    const authorityHref = authorityUrl(authority, authorityId);
    if (enriched) {
        const externalLinks = buildExternalLinks(enriched);
        if (externalLinks) {
            html += '<div class="person-detail-section">';
            html += '<h4>Externe Links</h4>';
            html += `<div class="person-detail-links">${externalLinks}</div>`;
            html += '</div>';
        }
    } else if (authorityHref) {
        html += '<div class="person-detail-section">';
        html += '<h4>Externe Links</h4>';
        html += `<div class="person-detail-links"><a href="${escapeHtml(authorityHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(authority.toUpperCase())}</a></div>`;
        html += '</div>';
    }

    html += '<div class="person-detail-actions">';

    const correspSearchUrl = buildCorrespSearchUrl(person);
    if (correspSearchUrl) {
        html += `<a href="${escapeHtml(correspSearchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
            <i class="fas fa-search" aria-hidden="true"></i> Bei correspSearch suchen
        </a>`;
    }

    if (!mentioned) html += `<button type="button" class="btn btn-basket person-add-basket-btn">
        <i class="fas fa-star" aria-hidden="true"></i> Person zum Korb
    </button>`;

    html += `<button type="button" class="btn btn-secondary btn-filter-person" data-person-id="${escapeHtml(personId)}">
        <i class="fas fa-filter" aria-hidden="true"></i> Briefe filtern
    </button>`;

    html += '</div></div>';

    body.innerHTML = html;
    body.querySelector('.person-enrich-btn')?.addEventListener('click', (e) => {
        loadPersonEnrichment(detail, e.currentTarget);
    });
    body.querySelector('.btn-filter-person').addEventListener('click', (e) => {
        closeModal(modal);
        deps.showLettersOfPerson(e.currentTarget.dataset.personId);
    });
    body.querySelector('.person-add-basket-btn')?.addEventListener('click', () => {
        showToast(addEntityToBasket('persons', personId));
    });
}
