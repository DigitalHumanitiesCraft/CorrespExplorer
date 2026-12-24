// Test Suite: the letter list. Places off the time axis, the direction of a letter seen from the
// person of the dataset, the groups of each order and the figure of the selection, with three
// values checked against an independent count of hsa-letters.json

import { assert } from './test-runner.js';
import { parseCMIF } from '../cmif-parser.js';
import { personKey } from '../utils.js';
import { offAxisReason, compareByDate, letterDirection, sortLetters, groupLetters, selectionProfile, exchangeOf, restoreLetterSearch, searchedLetters } from '../views/letters-view.js';
import { calendarBuckets, mountCalendar } from '../views/letters-calendar.js';
import { findEgo } from '../network-model.js';

const assertEqual = (actual, expected, label) => assert(actual === expected, `${label}: ${actual} statt ${expected}`);

const person = (name, id) => ({ name, id });
const letter = (date, extra = {}) => ({ date, sender: person('A', 'a'), recipient: person('B', 'b'), ...extra });

let hsa = null;
async function loadHsa() {
    if (!hsa) hsa = await (await fetch('data/hsa-letters.json')).json();
    return hsa;
}

export const LettersTests = {
    name: 'Briefliste',

    setup() {},

    tests: [
        {
            name: 'Die Briefsuche liest die Adresse der Edition nicht mit (HSA)',
            async run() {
                const { letters } = await loadHsa();
                try {
                    restoreLetterSearch('http');
                    assertEqual(searchedLetters(letters).length, 0, 'Treffer für „http“');
                    restoreLetterSearch('Graz');
                    const hits = searchedLetters(letters);
                    assert(hits.length > 0 && hits.length < letters.length, `„Graz“ trifft ${hits.length} von ${letters.length}`);
                    const letter = letters.find(l => l.url);
                    restoreLetterSearch(` ${letter.url} `);
                    assert(searchedLetters(letters).includes(letter), `Eingefügte Adresse ${letter.url} findet ihren Brief nicht`);
                } finally {
                    restoreLetterSearch('');
                }
            }
        },
        {
            name: 'Die Briefsuche verlangt jedes Wort in beliebiger Folge, ein Tag steht nicht in einer größeren Zahl (HSA)',
            async run() {
                const { letters } = await loadHsa();
                const found = query => {
                    restoreLetterSearch(query);
                    return new Set(searchedLetters(letters));
                };
                try {
                    const spitzer = letters.filter(l => [l.sender, l.recipient].some(p => p?.name === 'Spitzer, Leo'));
                    assert(spitzer.length > 400, `${spitzer.length} Briefe mit Leo Spitzer`);
                    for (const query of ['Leo Spitzer', 'spitzer leo', 'Spitzer, Leo ']) {
                        const hits = found(query);
                        assert(spitzer.every(l => hits.has(l)), `„${query}“ findet nicht alle Briefe`);
                    }
                    assertEqual(found('Meyer Lübke').size, found('Meyer-Lubke').size, 'Schreibungen von Meyer-Lübke');
                    const day = [...found('4.2.1912')];
                    assert(day.length > 0 && day.every(l => l.date === '1912-02-04'), `${day.length} Briefe, darunter andere Tage`);
                    assertEqual(day.length, letters.filter(l => l.date === '1912-02-04').length, 'Briefe vom 4.2.1912');
                    const april = [...found('2. 4. 1917')];
                    assert(april.length > 0 && april.every(l => l.date === '1917-04-02'), `„2. 4. 1917“: ${april.length} Briefe, darunter andere Tage`);
                } finally {
                    restoreLetterSearch('');
                }
            }
        },
        {
            name: 'Die Briefliste erkennt die Richtung auch aus Sicht eines Mitabsenders',
            async run() {
                const { letters: [record] } = await parseCMIF('data/test-letter-records-c.xml');
                const coSender = record.senders.find(person => personKey(person) !== personKey(record.sender));
                assert(coSender, 'Der Prüffall enthält einen Mitabsender');
                assertEqual(letterDirection(record, personKey(coSender))?.dir, 'to', 'Richtung aus Sicht des Mitabsenders');
            }
        },
        {
            name: 'Briefkalender: Richtungen, Teilmengen und Belege des 30. Dezember 1913',
            async run() {
                const { letters } = await loadHsa();
                const centre = findEgo(letters);
                const host = document.createElement('div');
                const anchor = host.appendChild(document.createElement('div'));
                let hits = [];
                const update = mountCalendar(anchor, {
                    directionOf: letterDirection, renderEvidence: (_, rows) => { hits = rows; },
                    bindRows() {}, clearEvidence() {}
                });
                update(letters.filter(l => l.year === 1913), { key: centre.id, name: centre.name }, 1913);
                assert(host.querySelector('details').open, 'Ein einzelnes gewähltes Jahr öffnet den Kalender');
                const summary = () => host.querySelector('.lc-unit').textContent;
                assert(summary().startsWith('333 Briefe im Jahr 1913, 328 mit genauem Tag'), 'Die Jahreszahl schließt die fünf Briefe ohne Tag ein');
                host.querySelector('[data-calendar-key="partial"]').click();
                assertEqual(hits.length, 5, 'Die fünf Briefe ohne Tag bleiben zugänglich');
                const day = host.querySelector('[data-calendar-key="1913-12-30"]');
                assert(day.getAttribute('aria-label').includes('3 eingehend, 1 ausgehend'), 'Beide Richtungen sind vor dem Öffnen lesbar');
                day.click();
                assertEqual(hits.length, 4, 'Alle vier Belege des Tages');
                assert(hits.every(l => l.date === '1913-12-30'), 'Jeder geöffnete Beleg gehört zum gewählten Tag');
                const direction = host.querySelector('[data-calendar-control="direction"]');
                direction.value = 'from';
                direction.dispatchEvent(new Event('change', { bubbles: true }));
                host.querySelector('[data-calendar-key="1913-12-30"]').click();
                assertEqual(hits.length, 3, 'Eingehende Briefe an die Bezugsperson');
                update(hits, null, 1913);
                assert(summary().startsWith('3 Briefe im Jahr 1913, 3 mit genauem Tag'), 'Die Zahlen folgen der ausgewählten Teilmenge');
                update(letters.filter(l => l.year === 1913), null, 1913);
                assert(!host.querySelector('.lc-bars, [data-calendar-control="direction"]'), 'Ohne Bezugsperson zeigt der Kalender nur Anzahlen');
            }
        },
        {
            name: 'Briefkalender: Jeder HSA-Brief genau einmal, 23 Briefe am 4. Februar 1912',
            async run() {
                const { letters } = await loadHsa();
                const { years, outside } = calendarBuckets(letters);
                const records = [...outside];
                for (const group of years.values()) {
                    records.push(...group.partial);
                    for (const [date, hits] of group.days) {
                        assert(hits.every(l => l.datePrecision === 'day' && l.date === date), 'Nur taggenaue Angaben erhalten eine Tageszelle');
                        records.push(...hits);
                    }
                }
                assertEqual(new Set(records).size, letters.length, 'Vollständige Zuordnung');
                assertEqual(records.length, letters.length, 'Jeder Brief genau einmal');
                assertEqual(years.get(1912).days.get('1912-02-04').length, 23, 'Belegte Aufgabe des Archivs');
            }
        },
        {
            name: 'offAxisReason: ohne Datum, nur als Text, unplausibel, nur Grenze, sonst null',
            run() {
                assertEqual(offAxisReason(letter(null)), 'undated', 'ohne Datum');
                assertEqual(offAxisReason(letter(null, { dateText: 'Anfang Mai' })), 'dateText', 'nur als Text');
                assertEqual(offAxisReason(letter('1290-01-01', { dateImplausible: true })), 'dateImplausible', 'unplausibel');
                assertEqual(offAxisReason(letter('1848', { dateBound: 'notAfter' })), 'dateBound', 'Grenze');
                assertEqual(offAxisReason(letter('1900-05-01')), null, 'datiert');
            }
        },
        {
            name: 'compareByDate: Briefe ohne Platz auf der Zeitachse stehen in beiden Richtungen am Ende, nach Grund geordnet',
            run() {
                const letters = [letter(null), letter('1901-01-01'), letter('1848', { dateBound: 'notBefore' }), letter('1900-01-01'), letter(null, { dateText: 'Mai' })];
                const desc = [...letters].sort((a, b) => compareByDate(a, b, -1)).map(l => l.date || l.dateText || 'x');
                const asc = [...letters].sort((a, b) => compareByDate(a, b, 1)).map(l => l.date || l.dateText || 'x');
                assertEqual(desc.join(' '), '1901-01-01 1900-01-01 1848 Mai x', 'absteigend');
                assertEqual(asc.join(' '), '1900-01-01 1901-01-01 1848 Mai x', 'aufsteigend');
            }
        },
        {
            name: 'letterDirection: an, von, weitere Empfänger und Briefe ohne die Person',
            run() {
                const c = person('C', 'c');
                const out = letterDirection({ sender: c, recipients: [person('A', 'a'), person('B', 'b')] }, 'c');
                assertEqual(out.dir, 'to', 'C schreibt');
                assertEqual(out.others.map(p => p.id).join(), 'a,b', 'an A und B');
                const back = letterDirection({ sender: person('A', 'a'), recipients: [person('B', 'b'), c] }, 'c');
                assertEqual(back.dir, 'from', 'C empfängt');
                assertEqual(back.others[0].id, 'a', 'von A');
                assertEqual(back.also.map(p => p.id).join(), 'b', 'auch an B');
                assertEqual(letterDirection(letter('1900'), 'c'), null, 'Brief ohne C');
                assertEqual(letterDirection(letter('1900'), null), null, 'ohne Person');
            }
        },
        {
            name: 'groupLetters: Jahre, Monate ab der Schwelle, Gruppen ohne Zeitachse am Ende, jeder Brief genau einmal',
            run() {
                const letters = [
                    ...['1900-01-02', '1900-01-05', '1900-03-01', '1900'].map(d => letter(d)),
                    letter('1901-02-02'),
                    letter(null), letter(null, { dateText: 'Mai' })
                ];
                const sorted = sortLetters(letters, 'date-asc');
                const groups = groupLetters(sorted, 'date-asc', { monthSplit: 3 });
                assertEqual(groups.map(g => `${g.label}/${g.sub}`).join(' '),
                    '1900/ohne Monat 1900/Januar 1900/März 1901/ Datum nur als Text/ Ohne Datum/', 'Gruppen');
                assertEqual(groups.reduce((n, g) => n + g.letters.length, 0), letters.length, 'Summe');
                const byName = groupLetters(sortLetters([letter('1900', { sender: person('Ärger', 'x') }), letter('1900', { sender: null })], 'person-asc'), 'person-asc');
                assertEqual(byName.map(g => g.label).join(' '), 'A Ohne Namen', 'Anfangsbuchstabe gefaltet, ohne Namen am Ende');
            }
        },
        {
            name: 'selectionProfile: leere Jahre bleiben als Spalte, die Spalten ergeben die Auswahl',
            run() {
                const letters = [letter('1900-01-01', { language: { code: 'de' } }), letter('1902-01-01'), letter(null)];
                const columns = selectionProfile(groupLetters(sortLetters(letters, 'date-desc'), 'date-desc'), 'date-desc');
                assertEqual(columns.map(c => `${c.top}:${c.total}`).join(' '), '1900:1 1901:0 1902:1 off:1', 'Spalten');
            }
        },
        {
            name: 'HSA: Spalte 1913, Spalte ohne Jahr und Briefe an und von der Person gegen eine eigene Zählung der Datei',
            async run() {
                const { letters } = await loadHsa();
                const columns = selectionProfile(groupLetters(sortLetters(letters, 'date-desc'), 'date-desc'), 'date-desc');
                const column = top => columns.find(c => c.top === top)?.total;
                assertEqual(column('1913'), letters.filter(l => (l.date || '').startsWith('1913')).length, 'Briefe 1913');
                assertEqual(column('off'), letters.filter(l => !l.date).length, 'Briefe ohne Datum');
                assertEqual(columns.reduce((n, c) => n + c.total, 0), letters.length, 'Summe der Spalten');
                const ego = findEgo(letters);
                const directions = letters.map(l => letterDirection(l, ego.id)?.dir);
                assertEqual(directions.filter(d => d === 'to').length, letters.filter(l => l.sender?.id === ego.id).length, 'Briefe der Person');
                assertEqual(directions.filter(d => d === 'from').length,
                    letters.filter(l => l.sender?.id !== ego.id && [l.recipient, ...(l.recipients || [])].some(r => r?.id === ego.id)).length, 'Briefe an die Person');
            }
        },
        {
            name: 'exchangeOf: voriger und nächster Brief zwischen Kuno Meyer und Schuchardt im HSA',
            async run() {
                const { letters } = await loadHsa();
                const at = number => exchangeOf(letters.find(l => l.id === `o:hsa.letter.${number}`), letters, { centre: '261931943' });
                const middle = at(3219);
                assertEqual(middle.total, 14, 'Briefe zwischen beiden');
                assertEqual(middle.previous.id, 'o:hsa.letter.3217', 'voriger Brief');
                assertEqual(middle.next.id, 'o:hsa.letter.3220', 'nächster Brief');
                assertEqual(middle.person.name, 'Meyer, Kuno', 'benannt nach der Person neben dem Zentrum');
                assertEqual(at(3208).previous, null, 'vor dem ersten steht keiner');
                assertEqual(at(3224).next, null, 'nach dem letzten steht keiner');
                const undated = at(6465);
                assert(!undated.dated && !undated.previous && !undated.next, 'ein Brief ohne Datum hat keine Nachbarn');
            }
        },
        {
            name: 'exchangeOf: das Paar bleibt beim Weitergehen, doppelte Kennungen halten nicht auf',
            run() {
                const [a, b, c] = ['A', 'B', 'C'].map(n => person(n, n.toLowerCase()));
                const from = (date, recipients, id) => ({ id, date, sender: c, recipient: recipients[0], recipients });
                const all = [from('1900-01-01', [a], 'd1'), from('1901-01-01', [b, a], 'd2'), from('1902-01-01', [a], 'd2'), from('1903-01-01', [b], 'd3'), from('1904-01-01', [a], 'd4')];
                const seen = [];
                let at = all[0];
                while (at) {
                    seen.push(at.date.slice(0, 4));
                    at = exchangeOf(at, all, { person: 'a', partner: 'c' }).next;
                    if (seen.length > all.length) break;
                }
                assertEqual(seen.join(' '), '1900 1901 1902 1904', 'Folge zwischen A und C');
            }
        },
        {
            name: 'exchangeOf: das gewählte Paar bei mehreren Empfängern, kein Briefwechsel ohne Gegenüber',
            run() {
                const c = person('C', 'c');
                const joint = letter('1900-01-02', { recipients: [person('B', 'b'), c] });
                const all = [letter('1900-01-01'), joint, letter('1900-01-03', { recipient: c })];
                assertEqual(exchangeOf(joint, all).partner.name, 'B', 'ohne Wahl der erste Empfänger');
                const chosen = exchangeOf(joint, all, { person: 'a', partner: 'c' });
                assertEqual(chosen.partner.name, 'C', 'der gewählte Partner');
                assertEqual(chosen.next, all[2], 'nächster Brief an C');
                assertEqual(exchangeOf(letter('1900', { recipient: person('A', 'a') }), all), null, 'Brief an sich selbst');
                assertEqual(exchangeOf(letter('1900', { recipient: null }), all), null, 'ohne Empfänger');
            }
        }
    ]
};
