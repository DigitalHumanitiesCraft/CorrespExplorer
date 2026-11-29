import { parseCMIF } from '../cmif-parser.js';
import { exchangeYears, indexExchanges } from '../exchange-analysis.js';
import { personKey } from '../utils.js';
import { renderExchangeYearChart } from '../views/exchange-year-chart.js';
import { assert } from './test-runner.js';

export const ExchangeYearTests = {
    name: 'Jahresvergleich der Briefwechsel',
    tests: [{
        name: 'Ein Brief bleibt in seiner Jahresgruppe genau einmal erreichbar',
        async run() {
            const { letters } = await (await fetch('data/hsa-letters.json')).json();
            const letter = letters.find(item => item.id === 'o:hsa.letter.654');
            assert(letter && letter.year === 1913, 'Archivbeleg fehlt');
            const pair = [personKey(letter.sender), personKey(letter.recipient)];
            const index = indexExchanges([letter, letter], { pairs: [pair] });
            const byYear = exchangeYears(index, ...pair);
            const container = document.createElement('section');
            let opened;
            renderExchangeYearChart(container, {
                rows: [
                    { label: letter.sender.name, byYear },
                    { label: 'Leere Auswahl', byYear: new Map() }
                ],
                selectedYear: 1913,
                onOpenLetters: records => { opened = records; }
            });
            const buttons = container.querySelectorAll('.exchange-years__actions button');
            assert(buttons.length === 2 && buttons[1].disabled, 'Leere Reihe muss null Briefe zeigen');
            buttons[0].click();
            assert(opened?.length === 1 && opened[0] === letter, 'Die Säule muss genau den gezählten Archivbeleg öffnen');
        }
    }, {
        name: 'Eine jahresübergreifende Spanne öffnet ihren Beleg außerhalb der Jahresachse',
        async run() {
            const { letters } = await parseCMIF('data/test-uncertainty.xml');
            const letter = letters.find(item => item.url === 'https://example.org/letter/025');
            assert(letter?.year === 1850 && letter.datePrecision === 'range', 'Spannenbeleg fehlt');
            const pair = [personKey(letter.sender), personKey(letter.recipient)];
            const buckets = exchangeYears(indexExchanges([letter], { pairs: [pair] }), ...pair);
            const outside = buckets.get(null);
            assert(buckets.size === 1 && outside?.rows[0] === letter, 'Die Spanne darf nur außerhalb der Achse stehen');
            assert(outside.forward === 1 && outside.reverse === 0 && outside.both === 0, 'Die Rollen müssen erhalten bleiben');
        }
    }]
};
