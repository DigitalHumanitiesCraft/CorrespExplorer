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
            const container = document.createElement('section');
            let opened;
            renderExchangeYearChart(container, {
                rows: [
                    { label: letter.sender.name, letters: [letter, letter] },
                    { label: 'Leere Auswahl', letters: [] }
                ],
                selectedYear: 1913,
                onOpenLetters: records => { opened = records; }
            });
            const buttons = container.querySelectorAll('.exchange-years__actions button');
            assert(buttons.length === 2 && buttons[1].disabled, 'Leere Reihe muss null Briefe zeigen');
            buttons[0].click();
            assert(opened?.length === 1 && opened[0] === letter, 'Die Säule muss genau den gezählten Archivbeleg öffnen');
        }
    }]
};
