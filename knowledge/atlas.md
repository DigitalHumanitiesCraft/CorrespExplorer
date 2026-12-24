---
title: Raum-Zeit-Karte als Arbeitsfläche
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
language: de
authors: [Christopher Pollin]
created: 2026-11-28
updated: 2026-12-24
related: [project, design, specification, testing]
---

# Raum-Zeit-Karte als Arbeitsfläche

Die hier beschriebene Seite `atlas.html` ist am 24. Dezember 2026 entfernt. Das Dokument hält ihren letzten Stand (`c1f6c3a`) fest und wird nicht fortgeschrieben. Ihre Adressen leiten in die Übersicht des Explorers. Es ist Kandidat zur Löschung, sobald der Operator zustimmt.

## Bedienung und Forschungsaufgaben

Der Einstieg führt über die [Bestandssuche](design.md#suche-nach-veröffentlichten-briefen) zu Personen und registrierten CMIF-Dateien in correspSearch und zu eigenen CMIF-Dateien. Mitgelieferte Bestände öffnen sich über ihre Direktlinks in der Zeitansicht. Vor der Bestandswahl lädt der Atlas bei einem Importaufruf kein Beispiel. Die Seite „Über CorrespExplorer“ erläutert Datenquellen, Lizenzen, Zählregeln und die Anbindung an correspSearch. Die bekannten Explorer-Links bleiben verfügbar.

Die mitgelieferten Beispiele haben keinen Link auf dem Einstieg und öffnen sich über diese Adressen:

- [Graz 1913 in Zeit](../docs/atlas.html?dataset=hsa&view=time&place=2778067&from=1913&to=1913): Welche Briefe wurden 1913 aus Graz verschickt?
- [Graz in Raum–Zeit](../docs/atlas.html?dataset=hsa&view=spacetime&place=2778067&from=1885&to=1913)
- [Graz und Wien 1913](../docs/atlas.html?dataset=hsa&view=map&from=1913&to=1913&place=2778067&comparePlace=2761369&network=places) mit dem Personennetz des gewählten Absendeorts
- [Humboldt, Gauß und Bessel](../docs/atlas.html?dataset=triangle&view=exchanges): In welchen Jahren schrieben die drei einander?
- [Nachlass Schönbach](../docs/atlas.html?dataset=schoenbach): An wen gingen die fünf Briefe?
- [Schönbach in zwei Editionen](../docs/atlas.html?dataset=schoenbach-comparison&collectionYear=1900): Warum ergeben sich im Schuchardt Archiv für 1900 vier oder fünf Briefe? Die Antwort hängt an der [Datierung von Brief 8307](data.md#normdaten-und-anschlüsse).

Zeit steht neben einem räumlichen Einstieg. Ein Bestand mit ausreichender gemeinsamer Orts- und Jahresabdeckung bietet „Raum–Zeit“ mit Schrägansicht und Draufsicht. Ein Bestand mit ausreichender Ortsabdeckung bietet eine Karte. Die verfügbaren Darstellungen werden beim Laden des Bestands ermittelt. Filter wirken in der gemeinsamen Auswahl.

- Bis zwölf Nachweise zeigt Zeit eine lineare Zeitleiste mit tatsächlich verstrichener Zeit zwischen den Marken. Jede gerichtete Kombination aus Absender und Empfänger bildet eine Zeile. Taggenaue Angaben erscheinen als Punkte, Monate, Jahre und geschlossene Datumsbereiche als Strecken. Unplatzierbare Datierungen bleiben in der aufklappbaren Briefliste zugänglich. Jede Marke führt zum Editionsbeleg. Bei einem einzigen zuweisbaren Jahr und Monatsdaten zeigt Zeit ein Monatsprofil, bei mehreren Jahren ein Jahresprofil. Ohne zuweisbares Jahr ist die Briefliste verfügbar.
- Die 2D-Karte erscheint ab zehn kartierbaren Briefnachweisen an mindestens zwei Absendeorten im geladenen Bestand. Raum–Zeit setzt innerhalb des konfigurierten geografischen Rahmens mindestens zehn gemeinsam verortete und einem Jahr zuweisbare Nachweise voraus. Mindestens zwei Orte müssen in mehr als einem Jahr vorkommen. Diese Schwellen sind eine erste Darstellungsregel, die am Material geprüft wird. Sie beurteilen keine Edition.
- Das Monatsprofil zählt Nachweise mit zuweisbarem Monat und öffnet die Auswahl mit derselben Fußzeile wie das Jahresprofil. Nachweise ohne Monatszuweisung stehen in der Datenlage und bleiben in der Brieftabelle zugänglich.
- Die 2D-Karte zeigt Absendeorte als gefüllte Punkte. Ringe gruppieren nahe Orte, und ihre Zahlen summieren die Briefnachweise der Gruppe. Die Größe wächst mit der Zahl der zugeordneten Nachweise und hat eine lesbare Mindestgröße. Briefsprachen und Bestände lassen sich über die Seitenleiste filtern. In Raum–Zeit bleiben die Reihen farblich unterscheidbar.

Raum–Zeit verwendet die Höhe für das Versandjahr und die Breite der Jahresmarke für die Zahl der Nachweise. Farbe kennzeichnet dort je nach Bestandskonfiguration Sprache, Bestand oder Briefwechsel. Eine Jahresmarke öffnet die Belege des Orts im gewählten Jahr. Zeit und der räumliche Arbeitsbereich teilen die Auswahl. Beim Perspektivwechsel zeigt die Draufsicht alle Absendeorte der gefilterten Auswahl. Ein gewählter Ort mit Jahresbezug behält seinen eigenen Belegumfang. Die 2D-Kamera behält ihren Ausschnitt bei Filter- und Grundkartenwechsel.

Absender, Empfänger und erwähnte Person sind getrennte Rollen. Absende- und Empfangsort sind eigene Filter. Sprach- und Themenfilter erscheinen gemäß Bestand. Zeit zeichnet ein Jahresprofil aus derselben Vorauswahl. Ein Klick, Ziehen oder die Tastatur wählen einen Zeitraum. Ein Tagesdatum öffnet die taggenauen Nachweise. 2D nutzt kartierbare Nachweise auch ohne zuweisbares Jahr. Die 3D-Karte benötigt Ort und Jahr. Datenlage und gemeinsame Brieftabelle geben Zugang zu den ausgeschlossenen Nachweisen.

CSV und JSON im Fuß exportieren die aktive Auswahl. Der Punktdialog exportiert die Briefe des geöffneten Orts oder Orts und Jahrs. Die Exportzeilen enthalten Editionsherkunft und Quellenangaben. JSON enthält auch Filterzustand und Umfang. Ein Link rekonstruiert die Auswahl für die mitgelieferten Bestände. Ein am Kartenpunkt geöffneter Brief kann im Link stehen. Die Detailauswahl aus der Brieftabelle und aus der Chronologie wird separat verwaltet. Eigene Dateien bleiben im Browser. Der Wiederaufruf eines importierten Bestands erfolgt über die ursprüngliche Datei oder Quelle.

## Themen und Erschließung im Jahresprofil

Forschende möchten erkennen, ob sich die Häufigkeit eines Themas unter den thematisch erschlossenen Briefen verändert. Die Zeitansicht zeigt für den aktiven Zeitraum die Briefnachweise mit Versandjahr, die Nachweise mit mindestens einer Themenangabe und, bei Wahl eines Themas, dessen Treffer als Anteil an den thematisch erschlossenen Nachweisen. Jeder Briefnachweis erhöht die Abdeckung einmal. Der Nenner folgt allen Filtern mit Ausnahme des gewählten Themas. Fehlen im Bestand Themenangaben, entfällt der Themenschalter. Ohne thematisch erschlossene Nachweise im Zeitraum ist der Anteil nicht berechenbar.

Die Jahresbalken zeigen die Vergleichsmenge nach Sprache oder Bestand. Ein kurzer Querstrich je Jahr nutzt dieselbe Zählskala und zeigt die Treffer für das Thema. Nachweise ohne zugewiesenes Jahr stehen neben dem Profil. Das Profil zählt die Erschließungsangaben der vorliegenden Daten. Es erlaubt keine Aussage über Themen in unerschlossenen Briefen.

Auswahlsumme, Datenlage und Export im Fuß beziehen sich auf die aktiven Filter. Eine gewählte Marke behält beim Perspektivwechsel ihre eigenen Briefbelege. Ihr Dialog bietet eine separate Tabelle und einen eigenen CSV- und JSON-Export. Der JSON-Export nennt den Umfang und führt den Punkt nur im Punktexport. Geteilte Ansichtslinks übernehmen den aktuellen Belegfokus. Das Öffnen der Sidebar über den Arbeitskopf setzt den Fokus in die Filter. Escape schließt sie und gibt den Fokus an den Schalter zurück. Der Arbeitskopf bündelt Bestandswechsel, Bestandssuche und lokalen Import.

Der Browser-Smoke-Test prüft die Zählungen am HSA für 1908–1913 und 1914–1919, den unveränderten Nenner beim Themenwechsel und die Chronologie ohne Themensteuerung bei Schönbach. Die Aufgabe zum Ortsvergleich prüft die Zahl im Footer nach dem Öffnen eines Kartenpunkts und vergleicht sie mit dem JSON-Export. Der klassische Explorer lässt sich für den lokalen Vergleich aus Commit 02dce30 starten. Das HSA-JSON ist in beiden Ständen identisch.

## Bestandssuche und weitere Ansichten

Seit 2026-11-29 ersetzt die [Bestandssuche im Einstieg](design.md#suche-nach-veröffentlichten-briefen) die Beispiele. Sie sucht Personen und Bestände zugleich und zählt sie live in correspSearch. Im Atlas bleiben Katalog, Personensuche und Import über das Bestandsmenü erreichbar. Der Atlas-Dialog übernimmt die Auswahl und zeigt den Ladeumfang. Ein lokal bereitgestellter Auszug aus dem CMIF-Verzeichnis von correspSearch enthält Titel, Datenanbieter und Quell-URL. Das Eingabefeld filtert Titel und Datenanbieter beim Tippen. Die Jahresfelder begrenzen die anschließende Abfrage von Briefnachweisen. Die Anwendung ruft die gewählten Quellen mit der correspSearch-API ab. Die aktuelle Abrufobergrenze steht in der Konfiguration und im Dialog. Der Katalog enthält registrierte Briefverzeichnisse. Weitere Dateien lassen sich per URL oder lokal laden.

Pfeiltasten, Enter und Escape bedienen die Vorschläge. Die Bestandsvorschläge suchen im gebündelten Katalog. Erst das Laden ruft Briefnachweise ab. Die getrennte Personensuche schlägt Namen mit Normdaten aus dem Hugo Schuchardt Archiv vor und akzeptiert für weitere Personen auch eine GND-Nummer oder eine von correspSearch unterstützte Normdaten-URI. Die Abfrage kann Rollen und Zeitraum einschränken.

Das Atlas-Register der belegten Briefwechsel führt von einem Paar über Jahreszahlen und Schreibrichtung zum Editionsbeleg. Ein zweites Paar nutzt dieselbe lineare Jahresachse und Zählskala. Für undatierte Belege gibt es je Paar einen eigenen Zugang. Der Vergleich mehrerer Quellen zeigt getrennte Reihen auf einer Skala und weist gemeinsame Korrespondierende anhand gleicher Normdaten aus. Selbständige Nachweise verschiedener Editionen bleiben erhalten.

Erwähnungen und Ortsverbindungen erscheinen bei entsprechenden Angaben. Erwähnungen zählen je Person die Nachweise mit dokumentierter Nennung. Ortsverbindungen zeigen Paare belegter Absende- und Empfangsorte mit einem Zugang zu den Briefen. Diese Liste benötigt Ortsangaben. Eine geografische Verbindungslinie ist eine andere Darstellungsform und würde Koordinaten für beide Endpunkte voraussetzen. Im mitgelieferten HSA-Bestand fehlen Empfangsorte. Themen, Briefsprachen und Volltextlinks stehen je nach Edition zur Verfügung. Die Dokumentation des Standards beschreibt, welche zusätzlichen Angaben CMIF v2 unterstützt.

- [CMIF-Verzeichnis](https://correspsearch.net/en/data.html?view=cmiFiles)
- [correspSearch-API](https://correspsearch.net/en/api.html)
- [CMIF-Dokumentation](https://correspsearch.net/en/documentation.html)
- [Erschließung und Quellen des Atlas](data.md)

## Ortsvergleich in Raum und Zeit

Als Forschende möchte ich die Absendeorte zweier nach Ortskennung bestimmter Orte über denselben Zeitraum vergleichen und eine auffällige Jahresmarke an den zugehörigen Briefen prüfen können.

Die Auswahl eines zweiten kartierbaren Absendeorts nimmt die Nachweise beider Orte in dieselbe gefilterte Auswahl auf. Der Ausschnitt wird auf das Ortspaar eingestellt. Die Zeitachse nutzt den gewählten Zeitraum, und die Jahreslinien verbinden die beiden Ortsreihen. Der Vergleich zeigt die Zahl aller ausgewählten Nachweise je Ort. Bei kurzen Zeiträumen stehen die genauen Jahreswerte an den Marken. Eine markierte Stelle schränkt die Belegliste auf diesen Ort und dieses Jahr ein. Im lokalen Normdatencache unterscheidbare, gleichlautende Ortsangaben bleiben getrennt und erhalten bei Bedarf einen Zusatz in der Liste. Die Angabe der Edition bleibt am Briefbeleg lesbar.

„Schräg“ und „Draufsicht“ liegen im räumlichen Arbeitsbereich. Nach einer Kamerabewegung übernimmt die andere Perspektive den geografischen Fokus und einen angenäherten Maßstab. Die Schrägansicht behält ihre Drehstellung bei einem Wechsel ohne Kamerabewegung in der Draufsicht. Beide Filter, die Auswahl eines Ortes und Jahres sowie der offene Editionsbeleg sind beim Wechsel verfügbar. Alte Karten- und Kameraparameter bleiben als Direkteinstiege verwendbar.

„Briefe öffnen“ am Arbeitskopf und der dortige Export beziehen sich auf beide Orte. Eine Linie im Netz öffnet nur die Belege dieser Verbindung am gewählten Absendeort. Paare außerhalb der sechs häufigsten stehen unter „Verbindungen“, auf dem Handy führt „Zum Personennetz“ zur Grafik.

Grafik, Themenfilter, sichtbare Zeilen und Export können verschiedene Zahlen nennen, ohne dass eine falsch ist. Von den 59 Grazer Briefen des Jahres 1913 haben 37 Themenangaben, die Liste zeigt zunächst einen Teil der Zeilen, der Export umfasst alle Treffer, und eine Suche in der Liste schränkt den Listenexport ein. „Ohne Versandjahr“ zählt Briefe außerhalb der gewählten Jahresauswahl.

### Forschungsaufgabe und Nutzungsprüfung

Wann verschiebt sich das zeitliche Aufkommen der Briefnachweise zwischen zwei Absendeorten, und welche Editionsbelege erklären die auffälligen Jahre? Die Aufgabe prüft, ob die Schrägansicht aufeinanderfolgende Schwerpunkte lesbar macht. Die Bezugsgröße ist der Briefnachweis des geladenen Bestands. Historische Ursachen werden am Brieftext geprüft.

Der Referenzfall verwendet das gebündelte Hugo Schuchardt Archiv, die Ortskennungen Graz `2778067` und Wien `2761369` und das Zeitfenster 1900–1919. Im geprüften [Datenstand](../docs/data/hsa-letters.json) liegt das Maximum für Graz 1912 bei 132 Nachweisen und für die Kennung 2761369 im Jahr 1915 bei sieben. Der größere Teil der Wiener Briefe steht unter 2761368, mit dem Maximum 1917 bei 86 Nachweisen, beide Kennungen zusammen erreichen 1917 89. Der Referenzfall prüft deshalb die Trennung nach Kennung und erlaubt keine Aussage über das Briefaufkommen aus Wien ([data.md](data.md#hugo-schuchardt-archiv)). Dabei bleibt es, weil die Aufgabe Zählung und Belegweg je Kennung prüft. Eine Aufgabe nach dem Briefaufkommen aus Wien nimmt beide Kennungen zusammen. Für jedes Maximum soll ein Beleg aus dem richtigen Ort und Jahr geöffnet werden.

Für den Nutzungsvergleich erhalten Forschende dieselbe Aufgabenform entweder in der Schrägansicht oder mit Karte und Jahresprofil. Bei einem Wechsel der Ansicht verwenden sie ein anderes Ortspaar oder Zeitfenster mit vorab berechneter Referenzlösung. Die Reihenfolge der Ansichten wird gewechselt. Erfasst werden die richtigen Jahre und Zahlen, der geöffnete Editionsbeleg und die Zeit bis zur belegten Antwort. Der automatisierte Ortsvergleich prüft bereits Zählung und Belegweg. Die Nutzungsprüfung erfordert noch Aufgabenbearbeitungen durch Personen.

## 2D-Karte im lokalen Atlas

Als Forschende möchte ich die räumliche Verteilung meiner gefilterten Briefnachweise untersuchen, Kartenorte vergleichen und einen einzelnen Nachweis bis zur Edition verfolgen können. Die Kartenansicht soll auch bei einem Wechsel der Grundkarte dieselbe Frage und denselben Ausschnitt zeigen.

Die Karte füllt den Arbeitsbereich neben der einklappbaren Filterleiste. Zeitraum und Absendeort sind unmittelbar erreichbar. Sprach-, Rollen- und Themenfilter öffnen sich bei Bedarf. Bei geschlossener Leiste zeigt die Statuszeile die aktive Auswahl in Kurzform. „Bestand laden“ bündelt Katalog und Dateiimport. „Briefe“ und „Datenlage“ stehen bei der Auswahlzahl. Der mobile Arbeitskopf ordnet Produktname und Darstellung in einer Zeile an und die Bestandsaktionen in der nächsten.

Die 2D-Übersicht verwendet lokal mitgelieferte Natural-Earth-Geometrie. Der Schalter „Detaillierte Grundkarte“ wählt auf Wunsch den OpenFreeMap-Stil mit mehr topografischen Angaben. Bei einem Ausfall der externen Kacheln kehrt die Karte mit demselben Ausschnitt zur lokalen Übersicht zurück. Ohne WebGL zeichnet der gemeinsame SVG-Renderer die Karte. Die Briefliste und der Weg über den Absendeort bleiben in beiden Fällen nutzbar.

### Zählung und Belegzugang

Beobachtungseinheit ist der erfasste Briefnachweis. Die Datenlage unterscheidet die gefilterte Auswahl, ihre weltweit kartierbaren Nachweise mit nutzbarer Koordinate des Absendeorts und die Nachweise, deren Ortskoordinate im aktuellen 2D-Kartenfenster liegt. Raum–Zeit verlangt zusätzlich ein zuweisbares Versandjahr. Nachweise ohne Koordinate und Nachweise mit Koordinate außerhalb des Fensters bilden getrennte Gruppen. Eine fehlende Jahreszuweisung kann mit fehlender Koordinate zusammenfallen. Die Fensterzahl wird aus den Ortskoordinaten und Nachweiszahlen bestimmt. Sie hängt vom Ausschnitt und der Bildschirmgröße ab. Filter, Exporte und die Eignung eines Bestands für eine Darstellung richten sich nach der Auswahl beziehungsweise nach dem geladenen Bestand.

Ein Klick auf einen Gruppenring vergrößert den Ausschnitt. Bei dichten Bereichen priorisiert die Karte größere Gruppen bei der Beschriftung. Ein einzelner Ort öffnet seine Briefe direkt an der Karte. Das Belegfenster bleibt am Desktop in der Nähe der Marke und am unteren Kartenrand auf schmalen Bildschirmen. Die Ansicht zum einzelnen Nachweis hält die Herkunft der Editionsdaten und die Herkunft der Koordinate unterscheidbar. Ein digitaler Editionsbeleg führt zur Originaladresse. Bei gedruckten Nachweisen geben Bibliografie und Briefnummer die Fundstelle an. Bei einem lokalen Import ohne Beleg-URL nennen Dateiname und verfügbarer Quellschlüssel die Fundstelle. Die Briefliste bietet denselben Zugang per Tastatur und bei fehlender Karte.

### Aufgaben für die Bildschirmabnahme

- Im Hugo Schuchardt Archiv die Karte am Desktop und auf schmalem Bildschirm öffnen. Die Grundkarte nutzt den Arbeitsbereich bis zu seinen Rändern. Graz und Wien bleiben unterscheidbar. Die Beschriftung einer Ortsgruppe entspricht der Summe ihrer Nachweise.
- Den Ausschnitt verschieben, die Grundkarte und anschließend einen Filter wechseln. Prüfen, dass der Ausschnitt erhalten bleibt, die Datenmarken auf den Filter reagieren und eine weiterhin gültige Belegauswahl offen bleibt. „Ansicht zurücksetzen“ stellt die Startausdehnung wieder her.
- Über Graz und 1913 einen Nachweis mit Editionsbeleg und Koordinatenquelle öffnen. Die Zahlen für Auswahl, Kartierbarkeit und Kartenfenster getrennt gegen den Bestand prüfen. Beim Verschieben dürfen sich nur die Sichtzahlen ändern. Je einen Nachweis außerhalb des bisherigen HSA-Rahmens, ohne Koordinate und ohne zuweisbares Jahr prüfen. In der Briefliste die Fundstelle eines gedruckten und eines lokal importierten Nachweises wiederfinden.
- Die Grundkarte ohne externe Kacheln und ohne WebGL prüfen. Anschließend Schönbach, Bullinger 1545 und Schuchardt erneut öffnen. Die Bestandsregeln bestimmen den Einstieg und die verfügbaren Darstellungen. Direktlinks und der Zugang zum Editionsbeleg bleiben überprüfbar.

## Implementierung und Wiedereinstieg

`atlas-data.js` nutzt `parseCMIF`, `axisYear` und die vorhandenen Export- und Rollenfunktionen. Der Parser liest mit `sourceReferences: true` die Briefnummer und die über `@source` gewählte Bibliografie pro Nachweis. Die Originaldateien und ihre Lizenzhinweise sind unter `docs/data/atlas/` verknüpft. Die vorhandene Koordinatentabelle und die aus GeoNames ergänzten Werte bleiben nach ihrer Quelle unterscheidbar.

`atlas.js` verwaltet Auswahl, Filter und Belegfenster. `atlas-map.js` verwaltet die 2D-Kamera, Grundkarten, gruppierte Ortsmarken und Treffer. `spacetime-renderer.js` zeichnet den regionalen Raum–Zeit-Würfel und den SVG-Fallback für 2D. Die globale Ortsaggregation entsteht aus derselben gefilterten Auswahl. Die regionale Teilmenge für Raum–Zeit wird daraus abgeleitet. Der Kamerawechsel nutzt die Umrechnung der Grundebene im geteilten Raum–Zeit-Renderer und die Kartenkamera in `atlas-map.js`. Die Kamerageometrie wird bei einem Größenwechsel der Zeichenfläche neu vermessen. Die bisherige Raum-Zeit-Ansicht in `explore.html` bleibt über ihre bisherige URL erreichbar. Die ursprünglichen Aufrufer von `index.html` mit Parametern für Upload, Hinweis und Bestandsauswahl bleiben gültig.

## Gemeinsamer Raum-Zeit-Renderer

Der Raum–Zeit-Atlas, die klassische Raum–Zeit-Ansicht und der fokussierte Editionsvergleich teilen die orthografische Projektion und den Renderer. Raum–Zeit-Atlas und Editionsvergleich zeichnen ihre punktuellen Nachweise über dieselbe Scene-Funktion. Die kontinuierlichen Jahresprofile des Explorers bleiben als Darstellungsform im gemeinsamen Modul. Das Modul bietet die Geometrie und die Trefferflächen an. Auswahl, Sichtgrenzen und Zugang zum Brief bleiben in der jeweiligen Ansicht.

Die 2D-Karte zählt geografisch kartierbare Nachweise außerhalb des aktuellen Fensters separat. Raum–Zeit verwendet weiterhin den konfigurierten regionalen Rahmen. Der Explorer markiert weiter entfernte Orte hohl am Kartenrand. Der Editionsvergleich bietet regionale Sicht und Gesamtausdehnung. Die direkten URLs zu Bestand, Ort, Jahr, Briefauszug oder Editionsbeleg bleiben gültig.

Die Browserprüfung stellt den klassischen Link mit Graz 1913 und geöffnetem Briefauszug nach und öffnet den Brief aus dem HSA. Der Atlas-Test prüft den Wechsel zwischen Schrägansicht und Draufsicht, den Export und den lokalen CMIF-Import. Der Editionsvergleichstest prüft den Ortskonflikt von Habrovan, die zwei gleichdatierten Graz-Briefe, den unkartierten Brief und die Gesamtsicht mit Kairo.

## Start, Import und Briefnachweise

Bestände suchen lädt eine aus dem offiziellen CMIF-Verzeichnis erzeugte Liste. Der Refresh läuft über preprocessing/build_atlas_catalog.py. Erst nach Bestandswahl fragt der Browser die Briefmetadaten der correspSearch API v2 ab. Der schon vorhandene Ladeweg begrenzt die Zahl der geladenen Briefe je Abfrage. Ein Teilresultat wird angezeigt. Bei mehreren gewählten Quellen bleiben die Anbieter und ursprünglichen CMIF-Adressen erhalten. Ein ungültiger Upload wird einzeln gemeldet. Die übrigen Dateien werden geöffnet. Der aktive Import liegt im Arbeitsspeicher. Identische Dateiimporte und identische Quellabfragen werden in derselben Sitzung erkannt.

Die Brieftabelle in der gemeinsamen Fußzeile folgt der Auswahl. Der einzelne Brief nennt Rollen, Zeit, Orte, Quelle, Drucknachweis und, soweit vorhanden, einen TEI-Volltextlink. Die Link-Suche führt zur Volltextsuche von correspSearch. Eine Volltextindizierung innerhalb des CorrespExplorers ist offen. Die Metadatensuche der Brieftabelle arbeitet lokal.

`index.html` leitet in die Übersicht des Explorers. Der Einstieg unter `atlas.html#upload-home` zeigt neben Suche und Import das Jahresprofil des Hugo Schuchardt Archivs und ein Verzeichnis der Ansichten, die in den klassischen Explorer führen.

## Prüffälle für die Wahl der Darstellung

Schönbach öffnet zwei Briefwechsel mit fünf datierten Marken auf derselben Skala. Die zwei Briefe aus 1888 stehen deutlich näher beisammen als die Briefe aus verschiedenen Jahren. Die letzte Marke führt zum Editionsbeleg `schoenbach005`. Die correspSearch-Abfrage für Bullinger 1545 öffnet ein Monatsprofil und bietet Karte an. Die Monatswahl bleibt beim Wechsel in die Karte erhalten. Schuchardt öffnet das Jahresprofil und bietet beide Kartenperspektiven. Die vorhandenen Beleglinks für Graz und Königsberg greifen auch bei älteren URLs. Die Tests stehen in `tests/browser/smoke.py`. Der Bullinger-Fall läuft mit `--online`.

## Jahresbelege eines Orts

Wer einen Absendeort und mehrere Jahre wählt, liest in der Schrägansicht die Zeitachse für den gewählten Zeitraum. Erste und letzte belegte Jahresmarke zeigen Jahr und Briefzahl. Die Jahresmarke und das Feld „Jahresbelege“ zeigen eine Vorschau mit Ort, Jahr und Briefzahl. Von dort lassen sich die Jahresbelege öffnen. Der Kopf der Grafik öffnet die Briefliste der gesamten Auswahl. Beide Wege führen zur Liste unter der Karte und behalten deren Breite bei. Die Zeitansicht bietet die Jahreseingrenzung in der Grafik und über die Jahresgrenzen der Filterleiste.

## Schönbach in zwei Editionen

Die Raum-Zeit-Ansicht verlinkt den fokussierten Editionsvergleich in `edition-cube.html`. Die Ansicht verbindet die als identisch nachgewiesenen Normkennungen für Schönbach als Absender oder Empfänger. [Der GND-Datensatz](https://lobid.org/gnd/116859989.json) verknüpft die GND-Kennung der Nachlassedition mit der VIAF-Kennung des HSA. Die Briefe behalten ihre Editionszugehörigkeit.

Die Grundfläche zeigt verknüpfte Absendeorte, die Höhe das Versandjahr und die Farbe die Edition. Ein Punkt mit mehreren Nachweisen erlaubt die Einzelauswahl. Die Gesamtausdehnung schließt Kairo ein. Ein Brief ohne kartierbaren Ort bleibt im Register erreichbar.

Der Editionsvergleich zeichnet die Karte mit demselben Renderer wie der Atlas. `edition-cube-map.js` reicht die regional oder vollständig gefilterten Nachweise an den Renderer. In der Karte teilen Nachweise desselben Absendeorts und Jahres eine Marke. Editionsfarben gliedern diese Marke nach der Zahl der Nachweise. Die Briefauswahl und der Ortskonflikt liegen weiter in der Editionsansicht. Der URL-Parameter `record` öffnet einen bestimmten Brief.

Der [Brief vom 3. Dezember 1898](https://schoenbach.acdh.oeaw.ac.at/schoenbach001.html) nennt Habrovan in Mähren. Die [CMIF-Ortskennung](https://www.geonames.org/3076059) führt über Wikidata P1566 und P625 zu [Habrovany u Řehlovic](https://www.wikidata.org/wiki/Q1566967) in Böhmen. Die Ansicht kennzeichnet den Konflikt an der kartierten Normdatenposition. Eine historische Ortsidentifikation bleibt offen.

`node verification/check-edition-cube.cjs http://127.0.0.1:60943/edition-cube.html` prüft den Kartenpunkt, Editions- und Ortslinks, die Jahresüberlagerung, den nicht kartierbaren Nachweis sowie Rotation und Ausdehnung in Chromium. Die Basis-URL kann auf einen anderen lokalen Server für `docs/` zeigen.
