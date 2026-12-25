// Turns the short form of the bundled archive (preprocessing/build_compact_archive.mjs) back into letters.

const PRECISION = { 4: 'year', 7: 'month', 10: 'day' };

export function expandArchive(file) {
    const { columns } = file;
    // Letters share these objects. Only places.js writes into them, the coordinates of a place, once
    const mentioned = file.persons.map(([name, id, authority]) => ({ name, id, authority }));
    const parties = mentioned.map(person => ({ ...person, precision: person.id ? 'identified' : 'named' }));
    const topics = file.topics.map(([uri, label, category]) => ({ uri: uri === null ? null : file.topicStart + uri, label, category }));
    const letters = columns.id.map((rest, i) => {
        const id = file.idStart + rest;
        const date = columns.date[i];
        return {
            id,
            url: file.urlStart + id,
            sender: parties[columns.sender[i]],
            recipient: parties[columns.recipient[i]],
            date,
            dateTo: null,
            year: date ? Number(date.slice(0, 4)) : null,
            datePrecision: date ? PRECISION[date.length] : 'unknown',
            dateCertainty: null,
            place_sent: file.places[columns.place[i]],
            language: file.languages[columns.language[i]],
            mentions: {
                subjects: columns.topics[i].map(k => topics[k]),
                persons: columns.persons[i].map(k => mentioned[k]),
                places: columns.places[i].map(k => file.mentionedPlaces[k])
            }
        };
    });
    return { meta: file.meta, letters };
}
