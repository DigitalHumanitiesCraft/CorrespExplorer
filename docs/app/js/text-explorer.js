// The words of the explorer in both languages. Used as t.explorer. Names, places, topics and titles stay as
// the source gives them.
export default {
    de: {
        letters: (n, s) => `${s} ${n === 1 ? 'Brief' : 'Briefe'}`,
        from: name => `von ${name}`, to: name => `an ${name}`,
        toWord: 'an',
        between: 'zwischen anderen', oneSided: 'ohne Absender oder Empfänger', noRecipient: 'ohne Empfänger',
        unknown: 'unbekannt', undated: 'ohne Jahr', unsure: 'ohne sicheres Jahr', noDate: 'ohne Datum',
        before: (s, year) => `${s} vor ${year}`, since: (s, year) => `${s} nach ${year}`,
        none: 'keine verzeichnet', no: 'keine',
        noPlace: 'ohne Ort', unmapped: 'ohne Koordinaten', unmappedRest: 'weitere ohne Koordinaten', beyond: 'jenseits des Randes', offMap: 'Briefe nicht auf der Karte',
        otherPlaces: 'übrige Schreiborte', areas: 'Regionen', otherAreas: 'weitere Regionen', inexact: 'ohne genauen Ort', around: name => `${name} und Umgebung`,
        rest: 'übrige', otherLanguages: 'übrige Sprachen', notStated: 'ohne Angabe', noLanguage: 'ohne Sprachangabe', noTopic: 'ohne Thema',
        languages: 'Sprachen', places: 'Schreiborte', topics: 'Themen', persons: 'Personen', topic: name => `Thema ${name}`, languageTopic: name => `Sprache ${name}`, mentions: name => `erwähnt ${name}`,
        years: 'Briefe je Jahr', map: 'Karte der Schreiborte', all: 'Alle', list: 'Liste', listAll: 'Liste aller Briefe', growList: 'Liste vergrößern', listed: 'Briefe',
        parts: {
            persons: (n, s) => `${s} ${n === 1 ? 'Person' : 'Personen'}`, topics: (n, s) => `${s} ${n === 1 ? 'Thema' : 'Themen'}`,
            languages: (n, s) => `${s} ${n === 1 ? 'Sprache' : 'Sprachen'}`, places: (n, s) => `${s} ${n === 1 ? 'Schreibort' : 'Schreiborte'}`
        },
        rowReceived: 'erhielt', rowWrote: 'schrieb', others: s => `${s} andere`,
        plus: name => `${name} dazunehmen`, further: name => `oder ${name}`,
        firstYear: 'Erstes Jahr', lastYear: 'Letztes Jahr',
        sorts: { date: 'Datum', person: 'Person', place: 'Ort', language: 'Sprache' },
        enlarge: 'vergrößern', enlargePart: name => `${name} vergrößern`, shrink: 'Verkleinern', nearer: 'Näher', away: 'Weiter weg',
        remove: name => `${name} aufheben`,
        search: { persons: 'Person', places: 'Ort', topics: 'Thema', dates: 'Jahr' },
        kinds: { persons: 'Person', mentioned: 'Person, nur erwähnt', places: 'Ort', topics: 'Thema', languages: 'Sprache', dates: 'Datum' },
        nothing: 'Nichts gefunden',
        other: 'Andere Sammlung', copy: day => `Kopie vom ${day}`, ownFile: 'eigene Datei', archive: { title: 'Hugo Schuchardt Archiv', publisher: 'Universität Graz' },
        span: (a, b) => `${a} bis ${b}`, atEarliest: date => `frühestens ${date}`, atLatest: date => `spätestens ${date}`,
        shortEarliest: date => `ab ${date}`, shortLatest: date => `bis ${date}`,
        read: 'Brief in der Edition lesen', edition: 'Zur Edition', mentioned: 'Erwähnt',
        position: (s, of) => `${s}. von ${of} zwischen beiden`, previous: 'davor', next: 'danach', letter: 'Brief', back: s => `Zurück zu ${s}`
    },
    en: {
        letters: (n, s) => `${s} ${n === 1 ? 'letter' : 'letters'}`,
        from: name => `from ${name}`, to: name => `to ${name}`,
        toWord: 'to',
        between: 'between others', oneSided: 'without sender or recipient', noRecipient: 'without recipient',
        unknown: 'unknown', undated: 'without year', unsure: 'without certain year', noDate: 'undated',
        before: (s, year) => `${s} before ${year}`, since: (s, year) => `${s} after ${year}`,
        none: 'none recorded', no: 'none',
        noPlace: 'without place', unmapped: 'without coordinates', unmappedRest: 'others without coordinates', beyond: 'beyond its edge', offMap: 'Letters not on the map',
        otherPlaces: 'other places of writing', areas: 'regions', otherAreas: 'other regions', inexact: 'without exact place', around: name => `${name} and surroundings`,
        rest: 'other', otherLanguages: 'other languages', notStated: 'not recorded', noLanguage: 'without language', noTopic: 'without topic',
        languages: 'Languages', places: 'Written in', topics: 'Topics', persons: 'Persons', topic: name => `Topic ${name}`, languageTopic: name => `language ${name}`, mentions: name => `mentioning ${name}`,
        years: 'Letters per year', map: 'Map of places of writing', all: 'All', list: 'list', listAll: 'List of all letters', growList: 'Enlarge list', listed: 'Letters',
        parts: {
            persons: (n, s) => `${s} ${n === 1 ? 'person' : 'persons'}`, topics: (n, s) => `${s} ${n === 1 ? 'topic' : 'topics'}`,
            languages: (n, s) => `${s} ${n === 1 ? 'language' : 'languages'}`, places: (n, s) => `${s} ${n === 1 ? 'place of writing' : 'places of writing'}`
        },
        rowReceived: 'received', rowWrote: 'wrote', others: s => `${s} others`,
        plus: name => `Add ${name}`, further: name => `or ${name}`,
        firstYear: 'First year', lastYear: 'Last year',
        sorts: { date: 'Date', person: 'Person', place: 'Place', language: 'Language' },
        enlarge: 'enlarge', enlargePart: name => `Enlarge ${name}`, shrink: 'Make small', nearer: 'Zoom in', away: 'Zoom out',
        remove: name => `Remove ${name}`,
        search: { persons: 'Person', places: 'place', topics: 'topic', dates: 'year' },
        kinds: { persons: 'Person', mentioned: 'Person, only mentioned', places: 'Place', topics: 'Topic', languages: 'Language', dates: 'Date' },
        nothing: 'Nothing found',
        other: 'Other collection', copy: day => `copy of ${day}`, ownFile: 'your own file', archive: { title: 'Hugo Schuchardt Archiv', publisher: 'University of Graz' },
        span: (a, b) => `${a} to ${b}`, atEarliest: date => `not before ${date}`, atLatest: date => `not after ${date}`,
        shortEarliest: date => `from ${date}`, shortLatest: date => `until ${date}`,
        read: 'Read the letter in the edition', edition: 'Go to the edition', mentioned: 'Mentioned',
        position: (s, of) => `${s} of ${of} between the two`, previous: 'before', next: 'after', letter: 'Letter', back: s => `Back to ${s}`
    }
};
