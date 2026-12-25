// Where the letters of the open holding and the parts of the application come from, over the explorer.
import { describeHolding } from './collection.js';
import { make } from './dom.js';
import { letters, licenceOf, link, outward, partsUsed, terms } from './entry-panels.js';
import { dateText, t } from './language.js';
import { createOver } from './over.js';

export function createAbout() {
    const over = createOver('show', { panel: 'about', title: 'about-title', body: 'about-parts' });
    return {
        /** `gaps` are pairs of a word and the way to the letters that lack it. */
        show(data, gaps) {
            const editions = [...data.origins?.values() ?? [data]].map(one => ({ ...describeHolding(one), count: one.count }));
            const [holding] = editions, days = [...new Set(editions.map(one => one.retrieved).filter(Boolean))].sort();
            const { origins, skipped = [] } = data.meta.files ?? {};
            // Several own files can have a licence each
            const own = [...new Set((origins ?? []).map(one => describeHolding({ meta: one, sourceInfo: data.sourceInfo }).licence).filter(Boolean))];
            const licence = one => (/^https?:/.test(one.licence) ? outward(one.licence, licenceOf(one.licence)) : one.licence || t.entry.noLicence);
            const twice = data.origins ? data.letters.filter(letter => letter.parallels).length : 0;
            const byName = data.letters.filter(letter => Number.isFinite(letter.place_sent?.lat) && letter.place_sent.foundByName).length;
            over.title.textContent = t.entry.sources;
            over.cross.setAttribute('aria-label', t.entry.back);
            const missing = gaps.length ? [make('h2', {}, t.explorer.missing), Object.assign(terms(gaps), { className: 'gaps' })] : [];
            over.body.replaceChildren(terms([
                ...(data.origins ? editions.sort((a, b) => b.count - a.count).map(one => [licence(one), make('span', {}, link({ source: one.source }, {}, one.title), `, ${letters(one.count)}`)])
                    : [[t.entry.letterData, /^https?:/.test(holding.address) ? outward(holding.address, holding.title) : holding.title], ...(own.length > 1 ? own : [holding.licence]).map(one => [t.entry.licence, licence({ licence: one })])]),
                ...(skipped.length ? [[t.entry.notLoaded, skipped.map(one => one.name).join(', ')]] : []),
                ...(twice ? [[t.entry.twice, letters(twice)]] : []),
                ...(days.length ? [[t.entry.retrieved, days.map(day => dateText(day)).join(', ')]] : []),
                ...(byName ? [[t.entry.byName, letters(byName)]] : [])
            ]), ...missing, make('h2', {}, t.explorer.components), terms(partsUsed()));
            over.open();
        },
        hide: over.hide
    };
}
