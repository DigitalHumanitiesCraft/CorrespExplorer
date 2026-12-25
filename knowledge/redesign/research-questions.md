---
title: Research questions
project:
  name: CorrespExplorer
  repository: https://github.com/DigitalHumanitiesCraft/CorrespExplorer
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: draft
language: en
created: 2026-12-24
updated: 2026-12-24
authors: [Christopher Pollin]
related: [project, data, design, evaluation]
---

# Research questions

This document says who works with letters, in which situations, and which questions the application answers. The situations were written by an agent on 22 December 2026 from published studies and played through on the Hugo Schuchardt Archive. Neither the operator nor researchers have confirmed them, so they remain proposals.

## What the studies have in common

The four studies read on Schuchardt's letters start from a person, a discipline or an object and then move between letters, printed works and other archives. Their evidence is the text of the letter. In the usability test of the Letters of 1916 most participants regarded people as the central object (Wusteman, 2017). Studies that work with letter metadata alone look for something conspicuous and check it against biographical knowledge or other data (Ryan et al., 2020; Pikkanen et al., 2025).

For the application this suggests three things, which are inferences. A path usually begins with something specific, most often a person, and the overview is a second way in. It ends at letters that someone reads in the edition. Every number raises the question whether it shows what happened or what has survived.

## Situations

| Situation | Question in the example | What the researcher decides | What counts as evidence |
|---|---|---|---|
| Find everything about a person | What does this holding contain about Rudolf Meringer? | which letters to read | the letters from, to and about the person; incomplete results cost trust (Wusteman, 2017) |
| Follow the reception of a claim | How did the field receive Gabelentz's thesis on Basque and Berber (Hurch & Purgay, 2019)? | whose judgement carries weight | the wording of letters by third persons together with reviews |
| Survey an exchange and interpret a pause | Did the exchange with Francesco D'Ovidio break off in 1915, and why (Schwägerl-Melchior, 2013)? | rupture, coincidence or loss | the pause, compared with other exchanges, and a statement in a letter |
| Interpret a letter in its context | Why does this letter say it this way? | whether a statement depends on the addressee | the letters before and after, and letters to others in the same days (Dumont, 2018) |
| Delimit a circle around a topic | Who belonged to the Basque studies network (Hurch, 2018)? | core, margin or only mentioned | the share of the topic in all letters of a person, and knowledge of the letters |
| Follow a trace through many letters | Where did the borrowed Basque dialect map go (Egger & Pallestrang, 2016)? | who had the object when | dated statements that support one another |

## Core questions

A view of the application can answer each question from metadata, and each names the point at which the metadata stop. The list was revised on 24 December 2026 after two independent critics, both language-model agents, had played the situations through on three sketched ideas.

1. With whom does an exchange begin, intensify, pause and end, and which exchanges fall silent together? The first and last letter are the first and last that survive. A pause in the record is no proof of a rupture.
2. Which side of an exchange survives, and who wrote when? For most of Schuchardt's correspondents only the letters to him are recorded, so an empty side means "not in this holding" and never "did not answer".
3. What is there from, to and about one person? Most of the persons mentioned in the archive never wrote to Schuchardt. Mentions are recorded incompletely, and the source file does not separate the letter from the editor's commentary.
4. With whom and when does a topic appear? Topics are assigned by the edition. A letter without a topic has not been shown to lack one, and a topic that appears with two correspondents has not been shown to pass from one to the other.
5. What surrounds one letter, in the same exchange and in the same days? Closeness in time is no connection in content.
6. From where was written, and how does that change? The place of receipt is missing in the Schuchardt archive and in most of the largest editions, so no way can be shown there. About a third of all records listed by correspSearch name it ([data.md](data.md#holdings-listed-by-correspsearch)). The ways are built, and whether they answer a question of researchers is open.
7. Where are letters, dates, places or descriptions missing, and what can therefore not be said?

Every question ends with letters that someone reads or keeps. Choosing, listing, keeping and exporting letters therefore belong to every view and are no question of their own.

Metadata do not show what a letter says, how intensely a topic was discussed, how close two people were, whether correspondents of the central person knew one another, or how a letter travelled.

## Open

- Which situations hold from the operator's and from researchers' point of view, and which matter most.
- The studies cover neither creole studies nor the dispute over sound laws. Editors and archivists who check a holding do not appear as users, although question 7 serves them. The editor is a persona of [specification.md](specification.md#epics-and-user-stories) on assumption only.

## Sources

Read in full by research agents on 22 December 2026 according to their own statement, with the statements used here checked against the texts by the session of that day.

- Dumont, S. (2018). correspSearch – Connecting Scholarly Editions of Letters. Journal of the Text Encoding Initiative, 10. https://doi.org/10.4000/jtei.1742
- Egger, E., & Pallestrang, K. (2016). „Sehr gerührt und zu innigem Dank verpflichtet […]“. Die Korrespondenz Michael Haberlandts mit Hugo Schuchardt. Grazer Linguistische Studien, 85, 25–56. https://unipub.uni-graz.at/gls/content/titleinfo/1572702/full.pdf
- Hurch, B. (2018). La red vascológica de Schuchardt. Anuario del Seminario de Filología Vasca „Julio de Urquijo“, 52(1–2), 353–379. https://doi.org/10.1387/asju.20208
- Hurch, B., & Purgay, K. (2019). The Basque-Berber connection of Georg von der Gabelentz. In J. McElvenny (Ed.), Georg von der Gabelentz and the Science of Language, 57–97. https://doi.org/10.5117/9789462986244/ch04
- Pikkanen, I., La Mela, M., Paloposki, H.-L., & Tuominen, J. (2025). A Critical Collection History of Nineteenth-century Women's Letters. Digital Humanities Quarterly, 19(4), preprint. https://seco.cs.aalto.fi/publications/2025/pikkanen-et-al-lettersampo-2025.pdf
- Ryan, Y., Ahnert, S., & Ahnert, R. (2020). Networking Archives. Quantitative History and the Contingent Archive. CEUR-WS, 2723, 385–396. https://ceur-ws.org/Vol-2723/short21.pdf
- Schwägerl-Melchior, V. (2013). „Mein Verhältnis zur Sprachwissenschaft ist das des unglücklichen Liebhabers“. Grazer Linguistische Studien, 80, 181–266. https://unipub.uni-graz.at/obvugroa/content/titleinfo/781537/full.pdf
- Wusteman, J. (2017). Usability testing the Letters of 1916 Digital Edition. Library Hi Tech, 35(1), 120–143, read as author's manuscript. https://doi.org/10.1108/LHT-10-2016-0111
