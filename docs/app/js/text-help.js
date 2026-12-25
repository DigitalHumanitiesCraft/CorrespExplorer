// The words of the help in both languages, used as t.help. The help stands in no view, only in its own panel.
export default {
    de: {
        link: 'Hilfe und Impressum',
        title: 'Hilfe',
        signs: 'Zeichen',
        sign: {
            bars: 'Eine Säule zeigt die Briefe eines Jahres. Nach oben stehen die Briefe der Person, um die es in der Sammlung geht, nach unten die Briefe an sie.',
            squares: 'Ein Quadrat ist ein Brief.',
            circle: 'Briefe aus einem Ort und seiner nahen Umgebung. Je größer die Fläche, desto mehr Briefe. Die Farben stehen für Sprachen oder Orte.',
            way: 'Der Weg der Briefe, breit am Schreibort und schmal am Empfangsort.',
            ring: 'Ein Ort, an dem die gezeigten Briefe nur ankamen.',
            faint: 'Orte mit Briefen außerhalb der Auswahl.',
            rest: 'Alle Sprachen oder Orte ohne eigene Farbe zusammen.',
            others: 'In der Zeile einer Person haben nur ihre zwei häufigsten Sprachen oder Orte eine Farbe, alle anderen sind dort grau.',
            form: 'Auf der Startseite steht jede Form für eine Edition oder die Editionen einer Person, so dick wie die Briefe eines Jahres. Je näher eine Form mit Namen an der Zeitachse steht, desto mehr datierte Briefe hat sie.',
            handle: 'Der Griff an beiden Enden der Zeitachse. Ziehen wählt einen Zeitraum.',
            plus: 'Fügt der Auswahl etwas hinzu.',
            cross: 'Nimmt etwas aus der Auswahl heraus.'
        },
        choosing: 'Auswählen',
        choosingText: [
            'Namen, Säulen, Kreise, Linien und Zahlen führen zu ihren Briefen. Mit gedrückter Umschalttaste kommt auf der Karte ein weiterer Ort hinzu.',
            'Escape schließt erst den Brief, dann die große Ansicht und hebt zuletzt die Auswahl auf.',
            'Die Adresse im Browser enthält die Auswahl. Wer sie weitergibt, zeigt anderen dieselben Briefe. Eine eigene Datei steckt nicht in der Adresse.'
        ],
        keeping: 'Sammeln und speichern',
        keepingText: [
            'Gesammelte Briefe stehen in einer eigenen Liste, auch wenn sie aus verschiedenen Sammlungen kommen. Die Liste bleibt in diesem Browser.',
            'CSV ist für Tabellenprogramme gedacht, JSON für eigene Auswertungen. CMIF ist das Austauschformat der Briefeditionen.'
        ],
        counting: 'Zählung',
        countingText: [
            'Ein Brief zählt einmal, auch wenn mehrere Personen ihn schrieben oder erhielten. In der Zeile jeder dieser Personen zählt er mit.',
            'Briefe, die nur auf ein Jahr oder einen Monat datiert sind, stehen in ihrem Jahr. Reicht die Datierung über mehrere Jahre oder ist sie widersprüchlich, steht der Brief in keiner Säule. Seine Zahl steht unter der Zeitachse.',
            'Der Anteil eines Themas bezieht sich auf die Briefe, für die überhaupt ein Thema verzeichnet ist.',
            'Als erwähnt gilt eine Person nur in Briefen, die sie weder schrieb noch erhielt. Die meisten Editionen verzeichnen Erwähnungen gar nicht oder nur für einen Teil ihrer Briefe.',
            'In eckigen Klammern stehen Datum und Ort, wenn die Edition sie erschlossen hat. Was ein Bestand nicht verzeichnet, steht mit den Zahlen unter Quellen und Lizenzen.',
            'Unter der Karte steht, wie viele Briefe auf ihr fehlen und warum. Nennt die Edition nur den Namen eines Orts, kommt er nur auf die Karte, wenn dieser Name eindeutig ist.'
        ],
        files: 'Eigene Dateien',
        filesText: [
            'Lesbar sind Dateien im Format CMIF und Briefe in TEI XML mit correspDesc. Mehrere Dateien lassen sich zusammen öffnen.',
            'Eine eigene Datei bleibt in Ihrem Browser und wird nirgendwohin übertragen. Von manchen Editionen liegt hier eine Kopie, bei den anderen fragt der Browser deren Server oder correspSearch an.',
            'Den Text eines Briefs zeigt die Edition, in der er erschienen ist.'
        ],
        project: 'Projekt',
        projectText: 'CorrespExplorer ist ein Forschungsprototyp von Digital Humanities Craft. Er entsteht mit Coding-Agenten nach der Promptotyping-Methode.',
        links: { imprint: 'Impressum', feedback: 'Rückmeldung geben', code: 'Quellcode', method: 'Promptotyping', format: 'Beschreibung des Formats CMIF' }
    },
    en: {
        link: 'Help and imprint',
        title: 'Help',
        signs: 'Signs',
        sign: {
            bars: 'A bar shows the letters of one year. Above the line stand letters by the person the collection is about, below it letters to them.',
            squares: 'A square is one letter.',
            circle: 'Letters from a place and its close surroundings. The larger the area, the more letters. The colours stand for languages or places.',
            way: 'The way of the letters, wide at the place of writing and narrow at the place of receipt.',
            ring: 'A place where the letters shown only arrived.',
            faint: 'Places with letters outside the choice.',
            rest: 'All languages or places without a colour of their own.',
            others: 'In the row of a person only their two most frequent languages or places have a colour, all others are grey there.',
            form: 'On the start page each form stands for one edition or the editions of one person, as thick as the letters of a year. The nearer a form with a name stands to the time axis, the more dated letters it has.',
            handle: 'The handle at both ends of the time axis. Drag it to choose a period.',
            plus: 'Adds something to the choice.',
            cross: 'Takes something out of the choice.'
        },
        choosing: 'Choosing',
        choosingText: [
            'Names, bars, circles, lines and numbers lead to their letters. With the shift key held down, the map adds a further place.',
            'Escape first closes the letter, then the large view, and finally clears the choice.',
            'The address in the browser holds the choice. Whoever opens it sees the same letters. A file of your own is not part of the address.'
        ],
        keeping: 'Collecting and saving',
        keepingText: [
            'Collected letters stand in a list of their own, even if they come from different collections. The list stays in this browser.',
            'CSV is meant for spreadsheets, JSON for analyses of your own. CMIF is the exchange format of letter editions.'
        ],
        counting: 'Counting',
        countingText: [
            'A letter counts once, even if several persons wrote or received it. It counts in the row of each of these persons.',
            'Letters dated only to a year or a month stand in their year. If a date covers several years or contradicts itself, the letter stands in no bar. The number of such letters is given below the time axis.',
            'The share of a topic refers to the letters for which any topic is recorded.',
            'A person counts as mentioned only in letters they neither wrote nor received. Most editions record no mentions at all or only those of some of their letters.',
            'A date and a place stand in square brackets if the edition inferred them. What a collection does not record is listed with its numbers under sources and licences.',
            'Below the map you find how many letters are missing from it and why. Where the edition gives only the name of a place, it is on the map only if this name is unambiguous.'
        ],
        files: 'Your own files',
        filesText: [
            'You can open files in the CMIF format and letters in TEI XML with correspDesc. Several files can be opened together.',
            'A file of your own stays in your browser and is sent nowhere. There is a copy of some editions here, for the others the browser asks their server or correspSearch.',
            'The text of a letter is shown by the edition that published it.'
        ],
        project: 'Project',
        projectText: 'CorrespExplorer is a research prototype by Digital Humanities Craft. It is built with coding agents following the Promptotyping method.',
        links: { imprint: 'Imprint', feedback: 'Give feedback', code: 'Source code', method: 'Promptotyping method', format: 'Description of the CMIF format' }
    }
};
