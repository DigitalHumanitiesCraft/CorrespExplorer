---
title: Forschungssituationen
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: de
created: 2026-12-22
updated: 2026-12-22
authors: [Christopher Pollin]
related: [project, specification, design, data, plan, journal]
---

# Forschungssituationen

Dieses Dokument beschreibt sechs Situationen, in denen Forschende mit Briefen arbeiten, und hält fest, wie weit man in jeder mit CorrespExplorer kommt. Es ist die Grundlage für die Neuordnung von Navigation und Startseite ([design.md](design.md#2026-12-22-ordnung-der-ganzen-anwendung)). Alle Situationen sind Vorschläge der Session vom 2026-12-22. Weder der Operator noch Forschende haben sie bestätigt.

Eine Situation besteht aus Frage, Material, Arbeitsschritten, Entscheidung, Beleg und dem, was danach geschieht. Die Quellen beschreiben veröffentlichte Forschung und einen Usability-Test. Wie jemand diese Oberfläche bedient, zeigt keine von ihnen, deshalb folgt auf die Auswahl der Situationen ein Test mit Forschenden.

## Was die Quellen gemeinsam zeigen

Die vier gelesenen Studien zu Schuchardts Briefen gehen von einer Person, einem Fach oder einem Gegenstand aus und wechseln dann zwischen Briefen, Druckschriften und anderen Archiven. Der Beleg ist in ihnen der Text des Briefs. Im Usability-Test der Letters of 1916 sahen die meisten Testpersonen Menschen als den zentralen Gegenstand (Wusteman, 2017). Studien, die nur mit Briefmetadaten arbeiten, suchen Auffälliges und prüfen es an biographischem Wissen oder an anderen Daten (Ryan et al., 2020; Pikkanen et al., 2025).

Daraus leitet die Session drei Folgerungen für das Werkzeug ab. Der Weg beginnt meist bei etwas Bestimmtem, am häufigsten bei einer Person. Er endet bei Briefen, die jemand in der Edition liest. Und an jeder Zahl hängt die Frage, ob sie das Geschehen oder die Überlieferung zeigt.

## Einstieg

Der Operator hat die Frage, womit Forschende beginnen, am 2026-12-22 den Sessions überlassen ([Wortlaut](design.md#2026-12-22-einstieg-der-forschenden)). Ihre Antwort ist eine Ableitung aus den hier gelesenen Quellen: Der Einstieg ist die Suche nach etwas Bestimmtem, meist einer Person.

- Die vier gelesenen Studien zu Schuchardt gehen von einer Person, einem Fach oder einem Gegenstand aus. Im Usability-Test der Letters of 1916 sahen die meisten Testpersonen Menschen als zentralen Gegenstand.
- Mit einem Überblick beginnen Studien, die nur mit Metadaten arbeiten. Das ist ein eigener Weg und bleibt auf der Startseite sichtbar.
- Der Weg führt von der Person zu ihren Briefen und zum einzelnen Brief mit seinen Nachbarn und endet in der Edition.

Die Quellen beschreiben veröffentlichte Forschung. Wie Forschende diese Oberfläche benutzen, ist nicht erprobt.

## 1. Alles zu einer Person finden

- Frage: Was gibt es in diesem Bestand zu einer Person?
- Material: Briefe von ihr, an sie und über sie.
- Schritte: Namen suchen, eingrenzen, Briefe öffnen.
- Entscheidung: Welche Briefe werden gelesen?
- Beleg: der Brief. Unvollständige Treffer kosten Vertrauen, eine Testperson wollte der Suche nicht mehr glauben, nachdem ein zugehöriges Stück fehlte (Wusteman, 2017).
- Danach: zitieren, die Auswahl festhalten.

Am Werkzeug gespielt mit Rudolf Meringer und Ferdinand de Saussure. Für Meringer zeigt das Profil seine Briefe und die Briefe über ihn auf einer Achse und sagt, dass der Bestand keinen Brief an ihn enthält. Saussure hat keinen Brief geschrieben oder erhalten, die Suche unter „Personen“ fand ihn beim Durchspielen nicht, obwohl Briefe ihn nennen. So ging es mehr Personen, als Korrespondenten im Bestand stehen. Seit dem 22. Dezember 2026 findet die Suche auch sie, sagt „nur erwähnt“ und öffnet die Briefe, die sie nennen, als Auswahl aller Ansichten.

## 2. Die Aufnahme einer These verfolgen

- Frage: Wie nahm das Fach Gabelentz' These von der Verwandtschaft des Baskischen mit den Berbersprachen auf (Hurch & Purgay, 2019)?
- Material: Urteile über eine Person, auch in Briefen Dritter, dazu Vortrag, Buch und Rezensionen.
- Schritte: Ereignis datieren, Briefe der Person ab diesem Zeitpunkt lesen, danach Briefe anderer über sie.
- Entscheidung: Welchem Urteil kommt Gewicht zu? Zwei Briefe Adolf Toblers druckt die Studie im Anhang ab, weil ihr Bild der Person von den günstigen Biographien abweicht.
- Beleg: Brieftext zusammen mit der gedruckten Rezension. Die Studie zitiert dafür auch Schuchardts Brief an Otto Jespersen vom 16. Dezember 1893.
- Danach: Neubewertung der Stellung im Fach.

Am Werkzeug gelingt der Weg nur zum Teil. Das Profil von Gabelentz, auf 1893 und 1894 eingegrenzt, zeigt seinen Brief vom September 1893 und die Briefe, die ihn nennen, darunter beide von Tobler. Der Brief an Jespersen fehlt, weil die Quelldatei Gabelentz dort nicht als erwähnt verzeichnet. Über die Themen „Baskisch“ und „Berberisch“ ist er zu finden. Eine Liste von Erwähnungen ist also kein vollständiger Nachweis, und das Profil sagt seither, bei wie vielen Briefen Nennungen verzeichnet sind. Die Fußzeile zählt in diesem Moment nur seinen eigenen Brief, die Briefe über ihn gehören nicht zur Auswahl und lassen sich nicht gemeinsam als Liste öffnen oder exportieren. Druckschriften enthält der Bestand nur als Schlagwort.

Folgerung: Die Briefe über eine Person lassen sich wie ihre eigenen als Liste öffnen, merken und exportieren. Dabei steht, dass Erwähnungen unvollständig erfasst sind.

## 3. Einen Briefwechsel überblicken und eine Pause deuten

- Frage: Brach die Beziehung ab, und warum?
- Material: ein ganzer Briefwechsel im Zeitverlauf.
- Schritte: Vor dem genauen Lesen Vollständigkeit, Zeitraum, Dichte und das Verhältnis der Seiten prüfen (Stowe, 2002), dann die Briefe vor und nach der Pause lesen und mit anderen Briefwechseln vergleichen.
- Entscheidung: Abbruch, Zufall oder Verlust.
- Beleg: die Pause und eine Aussage im Brief. Schwägerl-Melchior (2013) stellt fest, dass der Briefwechsel mit Francesco D'Ovidio zwischen 1915 und 1919 ganz abreißt, und liest in Vosslers Briefen, wie der Krieg die Kontakte nach Italien unterbrach.
- Danach: Vergleich mit weiteren Korrespondenzen.

Am Werkzeug ist die Pause bei D'Ovidio im Profil sofort zu sehen, vom 10. Januar 1915 bis zum 7. November 1919. Das Bild zeigt aber auch frühere Pausen von rund drei Jahren. Die Kriegspause ist die längste, als Beleg für einen Abbruch genügt sie allein nicht. Welche anderen Briefwechsel im Krieg schweigen und danach weitergehen, zeigt keine Ansicht, obwohl die Daten es hergeben.

Folgerung: Eine Übersicht, in der viele Briefwechsel als Zeilen auf derselben Zeitachse stehen, würde den Vergleich ermöglichen. Der Atlas hat mit den Briefwechseln einen Ansatz dafür, der hier nicht geprüft wurde.

## 4. Einen Brief im Zusammenhang deuten

- Frage: Warum steht das so in diesem Brief?
- Material: der Brief, seine Nachbarn im Briefwechsel und gleichzeitige Briefe an andere.
- Schritte: Wer einen Brief deutet, zieht gewöhnlich den vorigen und den folgenden heran, die gleichzeitigen Briefe an Dritte oft nicht (Dumont, 2018). Der Autor begründet damit den Dienst correspSearch, erhoben hat er diese Praxis nicht.
- Entscheidung: Hängt die Aussage vom Adressaten ab? Für Humboldt ist das beschrieben (Dumont, 2018).
- Beleg: Vergleich der Texte.
- Danach: Deutung mit Belegstellen.

Am Werkzeug nennt der Briefdialog seit dem 22. Dezember 2026 den vorigen und den nächsten Brief desselben Briefwechsels mit Datum und Richtung und öffnet auf Wunsch alle Briefe zwischen beiden. Vorher begann dieser Weg beim neuesten Brief und führte bei einem Brief von Schuchardt in den ganzen Bestand. Gleichzeitige Briefe an andere erreicht man erst über den Kalender, die Zeitansicht oder die ungefilterte Liste.

Folgerung: Der Briefdialog zeigt auch, was in denselben Tagen sonst geschrieben wurde. Davon ausgehend öffnet sich jeder Brief in der Edition, wo nach den Angaben der Quelldatei für alle Briefe eine Transkription liegt.

## 5. Einen Kreis um ein Thema abgrenzen

- Frage: Wer gehörte zum baskologischen Netz um Schuchardt (Hurch, 2018)?
- Material: ganze Briefwechsel und einzelne Briefe.
- Schritte: Briefwechsel mit Bezug zum Baskischen sammeln und danach trennen, ob es darin hauptsächlich um das Baskische geht oder vorwiegend um anderes.
- Entscheidung: Kern, Rand oder nur am Rand erwähnt.
- Beleg: Kenntnis der Briefe und des Fachs.
- Danach: Aussagen über das Netz und seine Zeit.

Am Werkzeug führt das Thema „Baskisch“ zu den beteiligten Personen mit ihren Briefzahlen je Richtung. Die Trennung der Studie lässt sich damit nicht vorbereiten, weil neben den Briefen zum Thema die Zahl aller Briefe der Person nicht steht. Sie erscheint erst im Dialog der einzelnen Person.

Folgerung: Bei gewähltem Thema steht neben der Zahl der passenden Briefe die Zahl aller Briefe dieser Person. Eine Person fehlt auf diesem Weg ganz: Theodor Linschmann gehört in der Studie zum Netz, seine Korrespondenz ist in der CMIF-Datei des Bestands nicht enthalten.

## 6. Einer Spur durch viele Briefe folgen

- Frage: Wo blieb die baskische Dialektkarte, die Julio de Urquijo Rudolf Trebitsch geliehen hatte (Egger & Pallestrang, 2016)?
- Material: ein Gegenstand in den Briefen mehrerer Personen.
- Schritte: vom ersten Hinweis zu den Beteiligten, dann zu ihren Briefen im selben Zeitraum und schließlich in andere Archive.
- Entscheidung: Wer hatte die Karte wann?
- Beleg: datierte Aussagen, die einander stützen.
- Danach: Suche in den Sammlungen.

Am Werkzeug braucht man zwei Wege, und keiner genügt allein. Das Profil von Rudolf Trebitsch zeigt für 1919 bis 1921 die Briefe, die ihn nennen, darunter solche von Schuchardt, Urquijo, Haberlandt und Bouchal. Die Themen „Kartographie“ und „Materialsendung (kartographisch)“ führen zu den Briefen von Rudolf und Hella Pöch und zum Austausch zwischen Haberlandt und Schuchardt in den Jahren 1920 und 1921. Bouchals Brief vom Oktober 1919, kurz nachdem Bouchal die Karte gesehen hatte, erreicht man über keinen der beiden Wege, sondern über Bouchals eigene Briefe oder die Erwähnung von Pöch. Ob es im Brief um die Karte geht, zeigt nur der Text. Wer umgekehrt von der Studie kommt, kann einen dort zitierten Brief nicht über seine Bibliotheksnummer suchen, weil die CMIF-Datei sie nicht enthält.

Folgerung: Funde aus mehreren Personen und Themen lassen sich zu einer Sammlung verbinden, die man behält und von der aus man die Briefe der Reihe nach in der Edition öffnet. Eine Suche im Brieftext wäre für diese Situation der größte Gewinn, sie liegt außerhalb der heutigen Abgrenzung in [project.md](project.md).

## Muster oder Überlieferung

Diese Frage stellt sich in allen sechs Situationen. Schuchardt behielt keine Kopien seiner Briefe, und private Briefe wurden auf seinen Wunsch vernichtet (Hurch, 2018). Die meisten Briefwechsel des Bestands enthalten deshalb nur Briefe an ihn. Das Profil sagt es für eine einzelne Person, die Übersicht seit dem 22. Dezember 2026 in einem Satz für den ganzen Bestand. In anderen Beständen gilt Ähnliches, von Descartes an Mersenne sind viele Briefe verzeichnet, in der Gegenrichtung nur wenige (Leskinen et al., 2026).

Erschlossene Angaben sind im Bestand nicht erkennbar. Ein Brief Michael Haberlandts, dessen Jahr Egger und Pallestrang (2016) erst aus einer Romreise erschließen, steht in der CMIF-Datei mit vollem Datum ohne Vermerk.

Folgerung: Ansichten, die Schreibende vergleichen, dürfen eine fehlende Seite nicht wie ein Schweigen aussehen lassen.

## Ansichten ohne Situation

Keine der sechs Situationen beginnt bei der Raum-Zeit-Ansicht, beim Netzwerk des ganzen Bestands oder beim Vergleich zweier Orte, und für Themen im Zeitverlauf fanden die Recherchen keine Studie. Das belegt nicht, dass diese Ansichten nutzlos sind. Sie können einen Anlass zum Nachfragen geben, der in einer Veröffentlichung nicht mehr sichtbar ist. Für die Navigation folgt daraus, dass sie nicht am Anfang stehen müssen. Wie weit Briefe reisten, lässt sich am HSA nicht untersuchen, weil die Empfangsorte fehlen ([network-figures.md](network-figures.md)).

## Offene Fragen

- Welche Situationen stimmen aus Sicht des Operators, und welche sind die wichtigsten?
- Fehlt eine Situation? Die Quellen decken weder die Kreolistik noch den Streit um die Lautgesetze ab. Editor:innen und Archive, die einen Bestand prüfen wollen, kommen in ihnen nicht als Nutzende vor.
- Mit wem werden die ausgewählten Situationen erprobt?

## Quellen

Drei Recherche-Agenten haben die Quellen am 2026-12-22 nach eigener Angabe im Volltext gelesen. Die Session hat die hier verwendeten Aussagen an den Texten nachgelesen und die Angaben zum Bestand mit eigenen Auszählungen geprüft. Hurch (2018) schließt einzelne Briefe grundsätzlich ein, lässt sie in der zweiten Liste aber weg. Ein unabhängiger Prüfer hat den Text gegen Quellen, Daten und Code gelesen, seine Einwände sind eingearbeitet.

- Dumont, S. (2018). correspSearch – Connecting Scholarly Editions of Letters. Journal of the Text Encoding Initiative, 10. https://doi.org/10.4000/jtei.1742
- Egger, E., & Pallestrang, K. (2016). „Sehr gerührt und zu innigem Dank verpflichtet […]“. Die Korrespondenz Michael Haberlandts mit Hugo Schuchardt. Grazer Linguistische Studien, 85, 25–56. https://unipub.uni-graz.at/gls/content/titleinfo/1572702/full.pdf
- Hurch, B. (2018). La red vascológica de Schuchardt. Anuario del Seminario de Filología Vasca „Julio de Urquijo“, 52(1–2), 353–379. https://doi.org/10.1387/asju.20208
- Hurch, B., & Purgay, K. (2019). The Basque-Berber connection of Georg von der Gabelentz. In J. McElvenny (Hg.), Georg von der Gabelentz and the Science of Language, 57–97. https://doi.org/10.5117/9789462986244/ch04
- Leskinen, P., et al. (2026). Knowledge Graphs and Data Services for Studying Historical Epistolary Data. Semantic Web, 17(4), 1–16. https://doi.org/10.1177/22104968261452976
- Pikkanen, I., La Mela, M., Paloposki, H.-L., & Tuominen, J. (2025). A Critical Collection History of Nineteenth-century Women's Letters. Digital Humanities Quarterly, 19(4), Vorabfassung. https://seco.cs.aalto.fi/publications/2025/pikkanen-et-al-lettersampo-2025.pdf
- Ryan, Y., Ahnert, S., & Ahnert, R. (2020). Networking Archives. Quantitative History and the Contingent Archive. CEUR-WS, 2723, 385–396. https://ceur-ws.org/Vol-2723/short21.pdf
- Schwägerl-Melchior, V. (2013). „Mein Verhältnis zur Sprachwissenschaft ist das des unglücklichen Liebhabers“. Grazer Linguistische Studien, 80, 181–266. https://unipub.uni-graz.at/obvugroa/content/titleinfo/781537/full.pdf
- Stowe, S. (2002). Making Sense of Letters and Diaries. History Matters. https://historymatters.gmu.edu/mse/letters/letters.pdf
- Wusteman, J. (2017). Usability testing the Letters of 1916 Digital Edition. Library Hi Tech, 35(1), 120–143, gelesen als Autorinnenmanuskript. https://doi.org/10.1108/LHT-10-2016-0111
