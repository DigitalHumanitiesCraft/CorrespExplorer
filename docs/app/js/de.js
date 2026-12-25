// German text of the interface. Names, places, topics and titles stay as the source gives them.
export default {
    // Header, footer and messages of the one page. The words of the two pages are in text-entry.js and text-explorer.js.
    shell: {
        sources: 'Quellen und Lizenzen', code: 'Quellcode', close: 'Meldung schließen',
        loading: 'Briefdaten werden geladen',
        problems: {
            unreachable: ({ host }) => `${host} ist nicht erreichbar oder erlaubt keinen Abruf aus dem Browser. Die heruntergeladene Datei lässt sich hier öffnen.`,
            http: ({ status }) => `Unter dieser Adresse kam keine Datei (Fehler ${status}).`,
            scheme: 'Diese Adresse beginnt nicht mit https.',
            empty: 'Die Datei ist leer.',
            webpage: 'Das ist eine Webseite. Gebraucht wird die Adresse der XML-Datei.',
            xml: ({ line }) => `Das XML dieser Datei ist fehlerhaft${line ? `, Zeile ${line}` : ''}.`,
            notXml: 'Das ist keine XML-Datei.',
            notCmif: 'Diese Datei hat nicht das Format CMIF.',
            noLetters: 'Hier sind keine Briefe verzeichnet.',
            teiXml: 'Diese Abfrage liefert XML. correspSearch gibt sie unter tei-json.xql auch als JSON aus.',
            gone: 'Eine eigene Datei bleibt nur geöffnet, solange die Seite offen ist. Bitte noch einmal öffnen.',
            other: 'Die Briefdaten ließen sich nicht laden.'
        }
    },
    title: { app: 'CorrespExplorer' },
    monthInput: ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember']
};
