// Where the letters of the open holding and the parts of the application come from, over the explorer.
import { describeHolding } from './collection.js';
import { make } from './dom.js';
import { licenceOf, outward, partsUsed, terms } from './entry-panels.js';
import { dateText, t } from './language.js';
import { createOver } from './over.js';

export function createAbout() {
    const over = createOver('show', { panel: 'about', title: 'about-title', body: 'about-parts' });
    return {
        show(data) {
            const holding = describeHolding(data), isLink = /^https?:/.test(holding.licence);
            over.title.textContent = t.entry.sources;
            over.cross.setAttribute('aria-label', t.entry.back);
            over.body.replaceChildren(terms([
                [t.entry.letterData, /^https?:/.test(holding.address) ? outward(holding.address, holding.title) : holding.title],
                [t.entry.licence, isLink ? outward(holding.licence, licenceOf(holding.licence)) : holding.licence || t.entry.noLicence],
                ...(holding.retrieved ? [[t.entry.retrieved, dateText(holding.retrieved)]] : []),
                ...partsUsed()
            ]));
            over.open();
        },
        hide: over.hide
    };
}
