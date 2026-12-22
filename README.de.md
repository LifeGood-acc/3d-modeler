# 3D Modeler (Orca-Plugin)

[English](README.md) · Deutsch

<img src="editor/icon.png" width="96" height="96" alt="Logo von 3D Modeler: ein weißer Extrusionspfeil über einem Block auf einer grünen Kachel">

Erstelle geschlossene Körper aus Zahlen. Aus einem **Rezept** (einer kleinen JSON-Datei mit der Endung `.3dparam`, die Parameter und Schritte enthält) entsteht ein geschlossenes 3D-Modell, das du ansehen, messen, auf seine Eignung für den 3D-Druck prüfen und **als Kopie exportieren** kannst (3MF, STL, GLB, OBJ, PLY). Ändere eine Zahl, und die Form folgt sofort. Ein Agent kann das Rezept schreiben; der Editor übernimmt die Änderung. Alles läuft vollständig offline.

**Dies ist die kleine Fassung.** Sie enthält ausschließlich den schnellen Netz-Rechenkern (manifold-3d, 0,5 MB). Vier Funktionen benötigen den präzisen Rechenkern, der in diesem Paket nicht enthalten ist: die Schritte **Verrundung**, **Fase** und **Hohlkörper** sowie der **STEP-Export**. Diese Funktionen findet man im separaten Plugin [3D Modeler Precise](https://github.com/LifeGood-acc/3d-modeler-precise). Hier bleiben sie in der Oberfläche sichtbar und mit *braucht den präzisen Kern (in dieser Fassung nicht enthalten)* gekennzeichnet. Ein Rezept, das diese Schritte verwendet, öffnet sich mit einer Erklärung statt einer Fehlermeldung (siehe „Kleine Fassung“ unten). **Beide Plugins können zusammen installiert werden:** Beide öffnen `.3dparam`-Dateien. Sind beide installiert, öffnet Orca eine solche Datei in 3D Modeler (Orca entscheidet zwischen zwei Standardeditoren anhand der Plugin-ID; ein Plugin kann das nicht ändern). Wähle im Ansichtsumschalter über der Datei **3D Modeler Precise**, insbesondere für Verrundungen, Fasen, Hohlkörper und STEP. Im Plus-Menü sind die Vorlagen dieser Fassung als „3D Modeler (small): …“ gekennzeichnet, damit keine Vorlage doppelt erscheint. Weil OpenCascade (LGPL-2.1) nicht im Paket enthalten ist, enthält es keine LGPL-Komponente.

![3D Modeler: eine Rohrschellenhälfte mit zwei Schraubenbohrungen, 14 mm Breite und 22 mm Innendurchmesser](docs/images/cover.png)

[Bedienung](#bedienung) · [Rezeptformat](#das-rezeptformat-version-1) · [Agenten-Schnittstelle](#die-agenten-schnittstelle) · [Installation](#installation) · [Tests](#tests)

### Einen Lochkreisflansch ausprobieren

Wähle im **+**-Menü der Tab-Leiste die Vorlage **3D Modeler (small): Bolt-circle flange** (*Lochkreisflansch*). Ändere unter *Parameter* die Anzahl der Schraubenlöcher von 6 auf 4. Die gesenkten Bohrungen verteilen sich nun im Viertelkreisabstand auf dem Lochkreis von 60 mm. Prüfe das Teil mit *Prüfen* und speichere mit *Exportieren…* eine Netzkopie.

![Flansche mit sechs und vier Löchern bei gleichem Außendurchmesser und Lochkreis](docs/images/flange-bolt-count.png)

![Ein Bohrungsschritt, bei dem M5 in der Auswahl für Durchgangslöcher gewählt ist und der Durchmesser 5,5 mm beträgt](docs/images/clearance-hole.png)

Wähle für eine Bohrung unterhalb von *Durchmesser* in der Zeile *Durchgangsloch für Schraube* eine Schraubengröße (M1,6 bis M12, Reihe fein, mittel oder grob). Der passende Durchgangslochdurchmesser wird als einfache Zahl in den Schritt eingetragen und kann weiterhin geändert werden.

[Gehäuse und Deckel gemeinsam im Editor ansehen](docs/images/enclosure.png). [Ausgewähltes Gehäuseteil im Dunkelmodus ansehen](docs/images/selection-dark.png).

### Teile zusammenbauen

Wähle die Vorlage **Gehäuse, zusammengebaut** und wechsle unter der Ansicht zu **Zusammenbau**. Ziehe die Teile mit dem Regler auseinander und sieh unter **Prüfen** nach, wie sie zusammenpassen.

![Das Gehäuse im Zusammenbau, Deckel und Füße auseinandergezogen, daneben die Liste der Paare, die anliegen](docs/images/assembly.png)

## Angeforderte Berechtigungen

`execution: "sandboxed-ui"` und **keine zusätzlichen Berechtigungen (Capabilities)**: Das Plugin zeigt seinen eigenen Code in abgeschotteten Panels oder Editoren in Orca an; ein Editor liest jede Datei, die er öffnet.

Das Plugin kann keine Tabs öffnen, keine Befehle ausführen, keine anderen Dateien lesen und nicht auf das Netzwerk zugreifen (`connect-src 'self' data: blob:`, kein `eval`; die Seitenrichtlinie erlaubt außerdem `wasm-unsafe-eval`, das WebAssembly benötigt, sowie Inline-Skripte). Beim Speichern einer Kopie verwendet es Orcas eigenen Dialog *Speichern unter…* (das Plugin erfährt den Pfad nicht); ein Rezept wird über Orcas normale Dateispeicherung gesichert.

## Bedienung

- **Öffnen:** Öffne eine `*.3dparam`-Datei (sie wird in diesem Editor geöffnet) oder erstelle eine über das **+**-Menü der Tab-Leiste („3D Modeler (small): Plate with holes“, *Platte mit Löchern*, …). Das Panel *3D Modeler* in der rechten Seitenleiste funktioniert auch ohne Datei: Wähle eine Vorlage, bearbeite sie, exportiere sie oder sichere das Rezept mit *Rezept speichern unter…*.
- *Parameter*: eine Zahl oder ein Ausdruck (`width/2 - 5`, `max(a, b)`, `sin(30)*r`); ↑ ↓ ändern den Wert um 1 mm (⇧ 10, ⌥ 0,1). Ein Fehler wird unter der entsprechenden Zeile erklärt.
- *Merkmale*: Die Schritte werden von oben nach unten als Liste mit Editor angezeigt. *+ Merkmal* (Quader, Zylinder, Kugel, Extrusion, Rotation, Bohrung; Verrundung, Fase und Hohlkörper stehen in der Liste, sind aber als Funktionen des präzisen Kerns gekennzeichnet), Verschieben, Kopieren, Löschen. Das Formular für den gewählten Schritt enthält seine Zahlen, Lage und Drehung, *Muster* (*in Reihe* / *im Kreis*), *Spiegeln an*, *Zylindersenkung* und *Kegelsenkung*, *Durchgangsloch für Schraube* (M1,6 bis M12, Reihen fein/mittel/grob; trägt nur eine Zahl in den Durchmesser ein, selbst eingegebene Werte bleiben erhalten; Tabelle und Quelle in `editor/src/clearance.js`, nicht mit dem Wortlaut der ISO 273 abgeglichen), die **Kantenregeln** für eine Verrundung oder Fase (Kontrollkästchen; nur für Rezepte, die einen solchen Schritt schon enthalten) und das Profil einer Extrusion. Jede Änderung entspricht einem Rückgängig-Schritt; ein Klick markiert die Parameter, die der Schritt benutzt.
- *Prüfen*: Wasserdichtheit, Maße, Volumen, Gewicht (Werkstoff und Dichte), Teile (eine Liste, wenn das Rezept mehrere enthält), Löcher, Dreiecke, dünnste Wand (ein **Hinweis** aus einer Strahlen-Stichprobe über ein Raster, kein Beweis) und **Überhänge** (ein Hinweis auf nach unten zeigende Flächen, die um mehr als 45° abweichen und nicht auf dem Boden aufliegen; wähle *Überhänge einfärben*, um sie farbig zu markieren; Grenzwert `print.overhang`).
- *Zusammenbau*: Ein Rezept mit `assembly` ([Format](docs/FORMAT.md)) legt auch fest, wo die Teile im zusammengebauten Zustand sitzen. Unter der Ansicht zwischen *Druck* und *Zusammenbau* wechseln, die Teile mit dem Regler auseinanderziehen und unter *Prüfen* sehen, welche Paare anliegen, Spiel haben oder sich überschneiden; ein Klick auf ein Paar zeigt die Stelle. Die Stückliste darunter sagt, wie oft jedes Teil gedruckt werden muss. Exportierte Dateien behalten die Druckanordnung; bei GLB bietet der Dialog auch den Zusammenbau an. Die Vorlage *Gehäuse, zusammengebaut* zeigt alles zusammen.
- *Rezept*: Dieselbe Datei als Text; das, was ein Agent schreibt.
- **Exportieren…**: Wähle **3MF** für den 3D Model Viewer, dann **Export vorbereiten** und **Datei speichern …**. Der Dialog zeigt Dateiname, Dateigröße, Modellmaße, Einheiten, Achsen und Verluste der Kopie. Orca erhält die Kopie beim Öffnen seines Speicherdialogs. Der Namensvorschlag enthält die Revisionskennung. Ändert sich das Rezept bei offenem Speicherdialog, brich ab und exportiere erneut. Im `.3dparam`-Rezept kannst du das Modell weiter bearbeiten oder in Precise öffnen.
- **Lochbezug**: Wähle ein Loch unter **Merkmale** oder setze den Fokus auf einen seiner Parameter. Kreuze markieren die Werkzeugmitten aus dem Rezept. Randlinien zeigen die Innenränder, die im fertigen Netz erhalten sind. Die Rezeptmaße für zwei Löcher erscheinen, wenn beide Ränder im selben Teil und in derselben Ebene liegen. Per Klick ermittelte Werte im Dreiecksnetz sind Näherungen. Ein eindeutig passender Rezeptdurchmesser erscheint daneben.
- Tastenkürzel: `R` alles zeigen, `1`–`8` Ansichten, `D` Gesamtmaße, `P` Seitenleiste, `E` Export, `⌘Z` / `⇧⌘Z` rückgängig/wiederholen, `⌘S` an Orca übergeben (das speichert).

![Parameter einstellen, Formschritte bauen, Modell prüfen und exportieren.](docs/images/workflow.svg)

## Das Rezeptformat (Version 1)

```json
{
  "format": "3dparam", "version": 1, "unit": "mm", "name": "Plate",
  "params": { "length": { "value": 80, "label": { "en": "Length", "de": "Länge" }, "min": 20, "max": 300 }, "hole": 5 },
  "features": [
    { "type": "box", "name": "Plate", "size": ["length", 50, 6] },
    { "type": "hole", "name": "Corner holes", "d": "hole", "depth": "through", "at": ["-(length/2 - 8)", -17, 0],
      "pattern": { "kind": "linear", "n": [2, 2], "d": ["length - 16", 34] } }
  ]
}
```

Neben Körpern kann ein Rezept **verändernde Schritte** enthalten. Sie brauchen den präzisen Rechenkern, der in dieser Fassung nicht enthalten ist (siehe „Kleine Fassung“ unten); das Rezeptformat selbst ist in allen Fassungen gleich:

```json
{ "type": "fillet",  "name": "Rounded corners", "radius": 6,   "edges": "parallel-z" },
{ "type": "chamfer", "name": "Bevel the top",   "size": 1,     "edges": ["top"] },
{ "type": "shell",   "name": "Hollow",          "thickness": 2.4, "open": "top" }
```

`edges` ist eine **Regel, kein Klick**: `all`, `outer` (konvexe Außenkanten, nicht die Lochränder), `inner` (konkave Innenkanten), `top`, `bottom`, `holes` (Lochränder), `parallel-x`, `parallel-y`, `parallel-z` oder eine Liste daraus. Es werden nur echte Kanten berücksichtigt (ein Winkel zwischen Flächen von mindestens 10°; niemals die Naht eines Zylinders oder ein glatter Übergang). Eine Regel ohne Treffer oder ein Radius, der für die Kanten zu groß ist, führt zu einem Fehler mit Schrittnummer. Die Reihenfolge ist wie in der Werkstatt wichtig: zuerst den Block verrunden, dann die Löcher schneiden oder nach dem Verrunden aushöhlen (der Verrundungsradius muss größer als die Wandstärke bleiben, damit die Innenfläche der Rundung folgen kann). All das gilt für Fassungen mit dem präzisen Rechenkern.

Ein Rezept besteht aus **Daten**: Nichts darin wird ausgeführt. Jedes Feld wird in einer Tabelle nachgeschlagen, ein unbekannter Schlüssel ist ein Fehler. Ausdrücke durchlaufen einen eigens geschriebenen Parser (`+ - * / % ^`, Klammern, Parameternamen, `pi`, `sin cos tan` in Grad, `sqrt abs round floor ceil min max hypot`). Vieleckprofile dürfen in beide Umlaufrichtungen angegeben werden (im Uhrzeigersinn angegebene Profile werden umgedreht), dürfen sich aber nicht selbst schneiden. Grenzen: 200 Merkmale, 2.000 Instanzen eines Musters, 200 Zeichen pro Ausdruck, 1 MiB Text, Werte bis 100.000 mm, ein Dreiecksbudget von 1,5 Millionen für die Werkzeuge eines Rezepts.
Z zeigt nach oben (3D-Druck-Konvention); GLB-Kopien werden auf Y nach oben gedreht. Die vollständige Feldliste steht in `docs/FORMAT.md` (sowie im aus den Tabellen des Readers erzeugten `docs/3dparam.schema.json`); wie ein Agent ein Rezept schreibt, steht in `docs/AGENT-GUIDE.md`. Beispiele befinden sich unter `examples/`.

## Die Agenten-Schnittstelle

- **In Orca:** Ein Agent (oder Git oder eine Person) schreibt die `.3dparam`-Datei; der offene Editor übernimmt sie sofort (`orca.document.session` mit einem Drei-Wege-Merge nach Parameternamen, wenn eine eigene Änderung noch ausstand), nennt die Änderung („Die Datei wurde von außen geändert: Länge 80 → 100. Mit ↶ zurücknehmen.“), und die Änderung ist ein Rückgängig-Schritt. Ein Text, der kein Rezept ist, wird mit seiner **Zeilennummer** gemeldet; der Reiter *Rezept* zeigt dieselbe Zeile an und bietet einen Knopf, der den Cursor dorthin setzt.
- **Kommandozeile, gleicher Code, ohne Orca:** `node tools/3dparam.mjs check part.3dparam` (mit `--json`, `--param name=value`) gibt Maße, Volumen, Gewicht, Wasserdichtheit, Teile und die dünnste Wand aus, oder `file:line:column: error: ... [step N, path]` mit Exit-Code 1. `node tools/3dparam.mjs build part.3dparam --out part.3mf` (auch `.glb .stl .obj .ply`; `.step` benötigt den präzisen Kern und wird hier abgelehnt) schreibt dieselben Bytes wie der Export des Editors (ein Test vergleicht sie). `node tools/3dparam.mjs schema` gibt das JSON-Schema aus.

## Kleine Fassung

[So kennzeichnet der Editor Schritte, die den präzisen Rechenkern benötigen](docs/images/notice-light.png).

- **Netz-Rechenkern** (manifold-3d, 0,5 MB, wenige Millisekunden): boolesche Operationen, Extrusionen, Muster, Bohrungen. Kreise sind 48-eckige Vielecke (`segments` 8 bis 256). Das Ergebnis ist immer ein geschlossenes Netz.
- **Nicht in diesem Paket enthalten:** der präzise Rechenkern (OpenCascade über replicad), der exakte Kreise, Verrundungen und Fasen an gewählten Kanten, Aushöhlen und STEP-Export ermöglicht. In der Oberfläche bleiben die Schritte *Verrundung*, *Fase* und *Hohlkörper* unter *+ Merkmal* in der Liste, gekennzeichnet mit *braucht den präzisen Kern (in dieser Fassung nicht enthalten)*; dieselben Worte sind in dem Namen enthalten, den Tastatur- und Screenreader-Nutzer hören. Beim Auswählen wird erklärt, warum der Schritt nicht hinzugefügt werden kann. Im Exportdialog erklärt **STEP**, wie sich das Rezept in Precise öffnen lässt.
- **Ein Rezept, das ihn benötigt** (mit einem Schritt `fillet`, `chamfer` oder `shell`, auch zusammen mit `"engine": "mesh"`, oder mit `"engine": "precise"`), öffnet sich normal: Seine Schritte werden aufgelistet und seine Zahlen lassen sich bearbeiten, es wird aber keine Form berechnet. Ein Hinweis nennt den Schritt und erklärt, dass der präzise Kern in dieser Fassung nicht enthalten ist. Aus einem solchen Rezept wird nichts exportiert, damit nie versehentlich ein Teil ohne seine Verrundung erstellt wird. Entferne den Schritt (oder stelle `"engine"` auf `"auto"`), um den Rest zu sehen. Auf der Kommandozeile ergibt dasselbe Rezept einen Fehler mit Exit-Code 1. `examples/soap-dish.3dparam` ist ein solches Rezept.
- **3D Modeler Precise:** Das separate Plugin [3D Modeler Precise](https://github.com/LifeGood-acc/3d-modeler-precise) (Plugin-ID `3d-modeler-precise`) enthält den präzisen Rechenkern (OpenCascade, LGPL-2.1, mit Quellcode und Lizenztexten) und verarbeitet dieselben Rezepte mit Verrundung, Fase, Hohlkörper und STEP-Export. **Beide können installiert werden:** Beide öffnen `.3dparam`-Dateien; sind beide installiert, bietet der Ansichtsumschalter über der Datei beide Editoren an. 3D Modeler öffnet sich zuerst, und für Verrundungen, Fasen, Hohlkörper und STEP wird 3D Modeler Precise empfohlen. Die Auswahl im Umschalter gilt für diese Datei bis zum Neustart von Orca. Dieses Paket bleibt frei von LGPL-Komponenten.

![Der Reiter Prüfen unter der Rohrschelle zeigt ihre Maße in einem schmalen Fenster](docs/images/narrow-dark.png)

## Bedienkonzept

Die Werkzeugleiste folgt den Viewern: *Ansicht* ▾ · [*Fläche* ⇄ | *Darstellung* ▾] · *Messen* · *Exportieren…* · *Mehr* ⋯ · *Seitenleiste*; Tasten R, 1–8, F, M, D, W, G, P, E, + −, Esc (Einzeltasten lassen sich unter *Mehr → Tastenkürzel* ausschalten). Messen, Bild- und Filmexport sowie Tastenkürzel nutzen den gemeinsamen Code der Viewer.

## Ordnerstruktur

- `editor/src/` enthält reinen Code, der im Frame, im Worker und in Node läuft: `expr.js` (Ausdrücke), `recipe.js` (Prüfung und Planung), `kernel-manifold.js` (Plan → Körper), `thickness.js`, `exports.js`, `history.js`, `params.js`, `worker-client.js`, `normals.js`, `strings.js` (Deutsch und Englisch).
- `assembly.js` (Passungsprüfung), `assembly-view.js` (zusammengebaute und auseinandergezogene Teile, Texte je Paar), `editor/assembly-ui.js` (Umschalter, Regler, Liste), `editor/worker-assembly.js` (Prüfung in eigenem Worker)
- `worker-handler.js` (Worker-Protokoll, in Node testbar), `merge.js` (Drei-Wege-Merge der Rezepttexte); `editor/app.js`, `view.js`, `ui.js` bilden die Seite; `editor/worker.js` ist der Rechen-Worker; `src/edition.js` und `src/engines.js` legen die Fassung und ihre Worker fest; `editor/templates/` enthält Startvorlagen; `features-ui.js` den Reiter *Merkmale* (ein Formular pro Schritt), `export-dialog.js` den Exportdialog; `src/features.js` (Bearbeitung der Schritte), `src/parts.js` (mehrere Teile), `src/overhang.js`, `src/locate.js` (Zeilennummern), `src/diff.js`.
- `editor/vendor/` enthält manifold-3d und three.js (`dev/vendor.json`, `docs/VENDORED.md`); `editor/shared/` enthält Kopien des gemeinsamen Hilfscodes, den auch die verwandten Viewer-Plugins verwenden (ein Test schlägt fehl, wenn eine Kopie hier verändert wird).
- `tools/lib.mjs` ist die Node-Seite (gleicher Code, ohne Orca), `tools/3dparam.mjs` die Kommandozeile, `tools/schema.mjs` das Schema; `docs/` enthält Formatbeschreibung, Schema und Agenten-Leitfaden; `examples/` Rezepte als Ausgangspunkt für Agenten; `test/` Unit-Tests, Fuzzing und Repository-Regeln; `dev/` Testumgebung, End-to-End-Test sowie Vendor- und Synchronisierungsskripte.

## Tests

`orca plugin test .` (Unit-Tests, Fuzzing, Repository-Regeln), `orca plugin check .`, `orca plugin validate .` sowie die Browser-Tests `node dev/e2e-modeler.mjs` (benötigt die Playwright Chromium Headless Shell und python3: lädt den Editor unter Orcas Frame-Richtlinien, bearbeitet, macht Änderungen rückgängig, exportiert die Formate und vergleicht die Bytes mit denen, die Node aus demselben Rezept erzeugt), `e2e-m4.mjs`, `e2e-keys.mjs` (echte Tastenereignisse und Chromes Accessibility-Baum, kein Screenreader), `e2e-export.mjs` (PNG und WebM werden gemessen) und `e2e-measure.mjs` (echte Klicks gegen bekannte Maße).
`dev/e2e-lite.mjs` ist der Browser-Test dieser Fassung (gekennzeichnete Schritte, Hinweis, Tasten und Accessibility-Baum); `sh dev/e2e-all.sh [log-folder]` führt alle Browser-Tests nacheinander aus und gibt den Exit-Code jedes Tests aus. `FUZZ_N=150000 node --test test/fuzz.test.mjs` führt einen längeren Fuzz-Test aus.

## Installation

Veröffentlichte Versionen sind die Git-Tags `v<version>` von [https://github.com/LifeGood-acc/3d-modeler](https://github.com/LifeGood-acc/3d-modeler). Orcas Plugin-Verzeichnis listet öffentliche Repositories mit dem Thema `orca-plugin`. Um einen lokalen Checkout direkt auszuprobieren: `orca plugin dev load <folder>`.

Sobald das Plugin im Verzeichnis gelistet ist: Öffne in Orca **Einstellungen → Plugins**, suche **3D Modeler**, prüfe, worauf es zugreifen kann (nichts zusätzlich), installiere und aktiviere es. Klicke dann im Dateibaum auf eine `.3dparam`-Datei oder verwende für ein neues Rezept das **+**-Menü der Tab-Leiste.

## Lizenzen

Der eigene Code des Plugins steht unter MIT ([LICENSE](LICENSE)). Das Paket enthält **manifold-3d 3.5.5 (Apache-2.0)** und **three.js 0.187.0 (MIT)** als separate Dateien. Das WebAssembly-Modul von manifold-3d enthält weitere Bestandteile (Clipper2, die Emscripten-Laufzeitumgebung und C/C++-Bibliotheken); `LICENSES.md` listet sie auf und erklärt, was nicht nachgewiesen ist. **Dieses Paket enthält keine LGPL-Komponente:** OpenCascade, replicad und alle dazugehörigen Bestandteile sind nicht enthalten. Übersicht: [LICENSES.md](LICENSES.md); Texte, Herkunft und Prüfsummen: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) und [docs/VENDORED.md](docs/VENDORED.md) (jede mitgelieferte Datei mit ihrem SHA-256).

Der präzise Rechenkern befindet sich im separaten Plugin [3D Modeler Precise](https://github.com/LifeGood-acc/3d-modeler-precise). OpenCascade steht unter LGPL-2.1 mit der Open CASCADE exception 1.0; das Plugin enthält diese Lizenz, eine austauschbare Datei und ein Angebot des Quellcodes.

Dies ist keine Rechtsberatung; verbindlich sind die Lizenztexte.

## Entwicklung

Führe die vorhandene Node-Testsuite ohne Orca mit Node.js 20 oder neuer und Python 3 (für benötigte Testdaten) aus:

```sh
npm ci
npm test
```

Für Browser-Tests installiere die Playwright Headless Shell mit `npx playwright install chromium-headless-shell`. Die Orca-spezifische Validierung und Smoke-Tests in der App benötigen die Orca-Desktop-CLI.

```sh
orca plugin validate . && orca plugin check . && orca plugin test .
npm test                                     # unit tests, fuzz and repository rules
npm ci && npm run build                      # rebuild editor/vendor from the locked npm packages (package-lock.json); the result must equal the committed files
npm run verify-build                         # the same comparison without writing (also: node dev/vendor.mjs --check, offline)
sh dev/privacy-check.sh                      # no private data in any file or in the whole Git history (0 findings expected)
node dev/e2e-modeler.mjs                     # browser tests in headless Chrome (see "Tests" above)
```

## Unterstützung

Fehler und Wünsche: [GitHub Issues](https://github.com/LifeGood-acc/3d-modeler/issues). Bitte keine privaten Modelle anhängen; eine Beschreibung oder ein Rezept genügt.
