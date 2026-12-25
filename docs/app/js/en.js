// English text of the interface. Names, places, topics and titles stay as the source gives them.
export default {
    // Header, footer and messages of the one page. The words of the two pages are in text-entry.js and text-explorer.js.
    shell: {
        sources: 'Sources and licences', close: 'Close message',
        loading: 'Loading letter data', loadingEditions: (read, all) => `Loading letter data, ${read} of ${all} editions`,
        missing: (n, s) => `${n === 1 ? 'One file' : `${s} files`} could not be loaded, their letters are missing here: `,
        problems: {
            unreachable: ({ host }) => `${host} cannot be reached or does not allow requests from a browser. You can download the file and open it here.`,
            http: ({ status }) => `No file came from this address (error ${status}).`,
            scheme: 'This address does not begin with https.',
            empty: 'The file is empty.',
            webpage: 'This is a web page. The address of the XML file is needed.',
            xml: ({ line }) => `The XML of this file is broken${line ? `, line ${line}` : ''}.`,
            notXml: 'This is not an XML file.',
            notCmif: 'This file is not in the CMIF format.',
            noLetters: 'No letters are recorded here.',
            teiXml: 'This query returns XML. correspSearch also offers it as JSON under tei-json.xql.',
            noEditions: 'None of the editions with letters of this person could be loaded.',
            noFiles: 'None of these files holds readable letters.',
            gone: 'A file of your own stays open only as long as the page does. Please open it again.',
            other: 'The letter data could not be loaded.'
        }
    },
    title: { app: 'CorrespExplorer' },
    monthInput: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
};
