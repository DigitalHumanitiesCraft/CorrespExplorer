// The words of the collection in both languages. Used as t.collected. Functions take a number and its text, as in de.js.
export default {
    de: {
        title: 'Gesammelte Briefe', link: s => `Gesammelt ${s}`, none: 'Nichts gesammelt',
        keep: 'Sammeln', kept: 'Gesammelt', keepAll: 'Alle sammeln', keptAll: 'Alle gesammelt',
        full: 'Sammlung voll', room: limit => `Sammlung fasst ${limit} Briefe`,
        letters: (n, s) => `${s} ${n === 1 ? 'Brief' : 'Briefe'}`,
        ownFile: 'eigene Datei', fleeting: 'nur bis zum Schließen der Seite', copy: day => `Stand ${day}`,
        unknown: 'unbekannt', remove: name => `${name} entfernen`,
        clear: 'Alle entfernen', sure: s => `Wirklich ${s} entfernen`,
        save: 'Speichern', saveAs: format => `Als ${format} speichern`,
        without: fields => `CMIF ohne ${fields}`, fields: { signature: 'Signaturen', objectPids: 'Objektnummern', records: 'Doppeleinträge' },
        close: 'Sammlung schließen'
    },
    en: {
        title: 'Collected letters', link: s => `Collected ${s}`, none: 'Nothing collected',
        keep: 'Collect', kept: 'Collected', keepAll: 'Collect all', keptAll: 'All collected',
        full: 'Collection full', room: limit => `Collection holds ${limit} letters`,
        letters: (n, s) => `${s} ${n === 1 ? 'letter' : 'letters'}`,
        ownFile: 'your own file', fleeting: 'only until the page is closed', copy: day => `as of ${day}`,
        unknown: 'unknown', remove: name => `Remove ${name}`,
        clear: 'Remove all', sure: s => `Really remove ${s}`,
        save: 'Save', saveAs: format => `Save as ${format}`,
        without: fields => `CMIF without ${fields}`, fields: { signature: 'shelfmarks', objectPids: 'object numbers', records: 'double entries' },
        close: 'Close the collection'
    }
};
