// Saves letters as files. The files are made here from what the page already holds, no request is sent.
import { datasetToJson, lettersToCsv } from '../../js/export.js';
import { csvCell, downloadFile } from '../../js/utils.js';
import { lostInCmif, toCmif } from './cmif-writer.js';

/** Which holding a row belongs to and on what terms. They follow the columns of the published export. */
const COLUMNS = { holding: 'title', source: 'address', licence: 'licence', retrieved: 'retrieved', choice: 'choice', choice_address: 'at' };
const TYPES = { csv: 'text/csv;charset=utf-8', json: 'application/json', xml: 'application/xml' };
/** The forms a list can be saved in, by the ending of the file, with the name of the format. */
export const FORMATS = { csv: 'CSV', json: 'JSON', xml: 'CMIF' };

/** Letter by letter through the published export, so a line break inside a cell never ends a row. */
function toCsv(groups) {
    const head = lettersToCsv([]);
    const rows = groups.flatMap(group => {
        const about = Object.values(COLUMNS).map(field => csvCell(group[field] ?? ''));
        return group.letters.map(({ key, letter }) => [lettersToCsv([letter]).slice(head.length + 1), ...about, csvCell(key)].join(','));
    });
    return [[head, ...Object.keys(COLUMNS), 'letter_key'].join(','), ...rows].join('\n');
}

/** One holding in the format of the published export, several as a list of them. */
function toJson(groups, exported) {
    const one = ({ letters, meta, title, address, type, licence, retrieved, choice, at }) => JSON.parse(datasetToJson(letters.map(({ letter }) => letter), {
        meta, exported, source: { type, source: address, title, licence, retrieved }, filters: choice || at ? { choice, address: at } : undefined
    }));
    const parts = groups.map(one);
    return JSON.stringify(parts.length === 1 ? parts[0] : { format: parts[0].format, exported, holdings: parts }, null, 2);
}

/** The content of a file in one of FORMATS. */
export function contentOf(format, groups, exported = new Date().toISOString()) {
    if (format === 'csv') return toCsv(groups);
    return format === 'json' ? toJson(groups, exported) : toCmif(groups, exported.slice(0, 10));
}

/** "Hugo Schuchardt Archiv", "Georges Lacombe" as correspexplorer_hugo-schuchardt-archiv_georges-lacombe_2026-12-25.csv */
export function fileName(format, words, exported = new Date().toISOString()) {
    const plain = word => word.replace(/ß/g, 'ss').replace(/[äöü]/gi, sign => ({ ä: 'ae', ö: 'oe', ü: 'ue' })[sign.toLowerCase()]).replace(/æ/gi, 'ae').replace(/ø/gi, 'o').replace(/ł/gi, 'l').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
    return `${['correspexplorer', ...words.map(plain).filter(Boolean).slice(0, 4), exported.slice(0, 10)].join('_')}.${format}`;
}

export { lostInCmif };
export const save = (format, groups, words) => downloadFile(contentOf(format, groups), fileName(format, words), TYPES[format]);
