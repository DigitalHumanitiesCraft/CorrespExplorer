// One letter in the place of the list: who wrote to whom, when and where, and the way to its text.
import { safeUrl } from '../../js/utils.js';
import { make } from './dom.js';
import { NONE, neighbours, spokenName, surname } from './holding.js';
import { languageName, number, t } from './language.js';
import { FROM, TO, daysAround, exchangeOf } from './explorer-model.js';
import { EMPTY, atPlace, onWay } from './explorer-state.js';
import { editorial, goalsWith, languageWord, letterDate, lettersWord, partiesOf, spanText, topicWord } from './explorer-words.js';

const spread = (nodes, between) => nodes.flatMap((node, i) => (i ? [between, node] : [node]));

/** `openIn(text, source, letter)` leads to the letter in its own edition, `link(text, patch)` is a choice of its own, `step(text, letter)` leads to another letter. */
export function letterView(m, i, { persons, link, step, origin, titleOf, openIn, file }) {
    const { holding } = m, letter = holding.letters[i], f = holding.facts[i], words = t.explorer;
    const { from, to } = partiesOf(m, i);
    // The central person has no exchange of their own to choose, but a side
    const who = (keys, direction) => (keys.length ? spread(keys.map(key => link(spokenName(holding.nameOf(key)),
        m.pair || key === holding.ego?.key ? { ...EMPTY, direction: key === holding.ego?.key ? direction : 1 - direction } : { ...EMPTY, persons: [m.personAt.get(key)] })), ', ') : [words.unknown]);
    const received = goalsWith(m, i, (name, p) => (m.ways ? link(name, { ...EMPTY, ...onWay(null, m.places[p].key) }) : name));
    const place = f.place === NONE ? words.noPlace : link(m.places[m.placeOf[i]].name, { ...EMPTY, ...atPlace(f.place) });
    const { inferred, unsure } = editorial(letter), isGuess = f.place !== NONE && letter.place_sent.inferred;
    const written = isGuess ? ['[', place, ']'] : [place];
    const further = (letter.language?.further ?? []).map(one => languageName(one.code, one.label));
    const facts = [
        [letterDate(letter)],
        // Alone behind the names a place would read as that of the recipient
        received.length ? [...written, ' → ', ...spread(received, ', ')] : f.place === NONE ? [place] : [`${words.writtenIn} `, ...written],
        ...(f.language === NONE ? [] : [[link(languageWord(m, f.language), { ...EMPTY, languages: [f.language] }), further.map(name => `, ${name}`)]])
    ];
    const own = safeUrl(letter.url), meta = origin?.meta ?? file?.meta ?? holding.meta, edition = safeUrl(meta.sourceUrl) || safeUrl(meta.publishers?.[0]?.url);
    const url = own || edition;
    const row = exchangeOf(m, i, persons);
    const near = row && neighbours(holding, row, i);
    const around = daysAround(m, i);
    // Two of one family are told apart by their full names
    const pair = near ? row.persons.map(key => holding.nameOf(key)) : [], brief = new Set(pair.map(surname)).size === pair.length ? surname : spokenName;
    const writer = other => holding.facts[other].senders.filter(key => row.persons.includes(key)).map(key => brief(holding.nameOf(key))).join(', ');
    const beside = [[words.previous, near?.before], [words.next, near?.after]].filter(([, other]) => typeof other === 'number');
    const line = (name, content) => make('p', { class: 'choices' }, make('span', {}, name), make('span', {}, content));
    return [
        make('h2', {}, who(from, FROM), ` ${words.toWord} `, who(to, TO)),
        make('p', { class: 'facts' }, facts.map(content => make('span', {}, content))),
        url ? make('a', { id: 'read', href: url, target: '_blank', rel: 'noopener' }, `${own ? words.read : words.edition} ↗`) : null,
        near && row.letters.length > 1 ? make('p', { class: 'steps' }, make('span', {}, words.position(number(near.position), number(near.of))),
            beside.map(([word, other]) => make('span', {}, `${word} `, step(`${letterDate(holding.letters[other], { short: true })} ${words.from(writer(other))}`, other)))) : null,
        around?.count > 1 ? make('p', { class: 'around' }, link(`${spanText(around.start, around.end)}, ${lettersWord(around.count)}`, { ...EMPTY, start: around.start, end: around.end })) : null,
        f.topics.length ? line(words.topics, spread(f.topics.map(key => link(topicWord(holding, key), { ...EMPTY, topics: [key] })), ', ')) : null,
        f.mentioned.length ? line(words.mentioned, spread(f.mentioned.map(key => link(spokenName(holding.nameOf(key)), { ...EMPTY, mention: key })), ', ')) : null,
        inferred ? line(words.inferred, inferred) : null,
        unsure ? line(words.doubtful, unsure) : null,
        origin ? line(words.origin, openIn(titleOf(letter.file), letter.file, letter.origin.key)) : file ? line(words.file, file.name) : null,
        letter.parallels ? line(words.alsoIn, [...new Set(letter.parallels.map(one => titleOf(one.file)))].join(', ')) : null
    ].filter(Boolean);
}
