# Raumkarte (Raumwaerme Card)

Eine Dashboard-Karte für Home Assistant, die **alle beheizten Räume auf einer Seite** zeigt: wie warm es ist, wie warm es sein soll und ob gerade geheizt wird. Die Karte baut sich aus den Thermostaten, Räumen und Etagen auf, die Home Assistant schon kennt.

*English: [README.md](README.md)* · Website: [worldgate.de](https://worldgate.de/home-assistant/)

![Die Räume zweier Etagen als Kacheln, deren Größe den Quadratmetern folgt; rechts die Einzelheiten eines Raums mit Verlauf](docs/card-de.png)

## Wozu?

Ein Haus mit Fußbodenheizung hat schnell zehn oder fünfzehn Thermostate. Jedes als eigene Kachel ins Dashboard zu setzen, ergibt eine lange Seite, auf der die eine Frage untergeht: Wo stimmt es gerade nicht? Diese Karte zeigt alle Räume zusammen, hebt hervor, was heizt und was vom Soll abweicht, und kommt mit jedem neuen Thermostat von selbst mit.

Und weil ein Raum mit Fußbodenheizung erst Stunden später antwortet, gehört der Verlauf dazu: Ein Tipp auf den Raum zeigt Ist, Soll und Heizphasen des letzten Tages oder der letzten Woche.

## Was sie zeigt

**Die Kopfzeile**

- Wie viele Räume gerade heizen.
- Der Raum, der am weitesten unter seinem Soll liegt.
- Auf Wunsch weitere Werte, etwa Außen- und Vorlauftemperatur.

**Je Raum eine Kachel**

- Die gemessene Temperatur, darunter das Soll. Liefert der Raum eine Luftfeuchte, steht sie daneben – farbig, wenn sie zu trocken oder zu feucht ist.
- Heizt der Raum, färbt sich die Kachel warm und zeigt eine Flamme.
- Weicht der Raum mehr als die eingestellte Toleranz vom Soll ab, bekommt die Kachel links einen Streifen: blau für zu kalt, rot für zu warm, dazu die Abweichung in Kelvin.
- Ist ein Sensor für den Anteil „Ventil offen“ eingetragen, zeigt ein schmaler Balken am unteren Rand, wie viel der Raum in den letzten 24 Stunden geheizt hat.
- Die Räume stehen nach Etage gruppiert.

**Ein Raum im Einzelnen**

Ein Tipp auf die Kachel öffnet den Raum – auf breiten Bildschirmen rechts neben den Kacheln, am Handy direkt unter der Kachel:

- Die Wunschtemperatur mit Plus und Minus. Gesendet wird erst, wenn das Tippen aufgehört hat.
- Weitere Temperaturfühler im Raum, Luftfeuchte, Ventil, Betriebsart.
- Der Verlauf über 24 Stunden, 3 Tage oder 7 Tage: Ist, Soll, ein zweiter Fühler und als Band die Zeiten, in denen geheizt wurde, mit ihrem Anteil am Zeitraum.
- Auf Wunsch weitere Schalter und Werte, die zum Raum gehören, etwa ein Fensterkontakt.

Halten statt Tippen öffnet den gewohnten Dialog von Home Assistant.

## Drei Ansichten

Oben rechts in der Karte stehen bis zu drei kleine Knöpfe. Sie schalten zwischen den Ansichten um; die Karte merkt sich die Wahl je Browser.

| Ansicht | Was sie zeigt | Was sie braucht |
|---|---|---|
| **Kacheln** | Alle Räume gleich groß in einem Raster | nichts |
| **Nach Größe** | Je Etage ein Block; die Fläche jeder Kachel folgt den Quadratmetern des Raums | die Fläche der Räume in m² |
| **Grundriss** | Die Räume als Flächen in ihrer echten Lage | einen Umriss je Raum |

Ohne Angaben gibt es nur die Kacheln, und die Knöpfe bleiben weg. Sobald ein Raum eine Fläche hat, erscheint „Nach Größe“; sobald ein Raum einen Umriss hat, erscheint „Grundriss“.

**Nach Größe.** Die Fläche wird je Raum im Dialog eingetragen. Die Kacheln sind bewusst gedämpft: Ein Wohnzimmer mit 40 m² ist deutlich größer als ein Bad mit 5 m², aber nicht achtmal so groß – sonst wäre das Bad nicht mehr lesbar. Ein Raum ohne Angabe zählt wie ein mittlerer Raum. Die Reihenfolge ist die aus dem Dialog.

![Am Handy stehen die Räume in der Ansicht nach Größe zu zweit nebeneinander](docs/card-narrow-de.png)

**Grundriss.** Die Umrisse sind Listen von Punkten und stehen im YAML (siehe unten). Die Einheit ist beliebig, solange sie für eine Etage dieselbe ist. Räume ohne Umriss stehen als Kacheln unter dem Plan.

![Die Ansicht Grundriss: zwei Etagen mit den Räumen als Flächen](docs/card-plan-de.png)

Außerdem: Deutsch und Englisch, je nach Sprache in Home Assistant. Ein Einstellungsdialog – YAML ist nur für den Grundriss nötig.

## Was die Karte findet

Ohne jede Einstellung nimmt die Karte jedes Thermostat (`climate`-Entität), das nicht ausgeblendet ist:

- **Der Raum** ist der Bereich, dem das Thermostat oder sein Gerät zugeordnet ist. Die Kachel trägt den Namen des Bereichs.
- **Die Etage** ist die Etage des Bereichs. Die Etagen stehen in der Reihenfolge ihrer Ebene, sofern nichts anderes eingestellt ist.
- Hat ein Bereich **mehrere Thermostate**, bekommt jedes seine eigene Kachel mit dem Namen des Thermostats.
- **„Heizt“** liest die Karte aus `hvac_action: heating`. Ist für den Raum ein Ventil eingetragen, gilt stattdessen das Ventil.
- **Die Luftfeuchte** kommt vom Thermostat, sonst von einem Feuchtefühler am selben Gerät wie der Raumfühler, sonst vom ersten Feuchtefühler des Bereichs.

Thermostate, die keine Räume sind – etwa die Heizkreise einer Wärmepumpe –, lassen sich im Dialog weglassen. Räume ohne Thermostat lassen sich dazunehmen; sie zeigen dann nur den Messwert des ersten Temperaturfühlers im Bereich.

## Luftfeuchte und Lüften

Hat ein Raum eine Luftfeuchte, bewertet die Karte sie:

- **trocken** unter 35 %, **feucht** über 60 % (beides einstellbar), dazu **zu feucht** bei Schimmelgefahr.
- **Schimmelgefahr** rechnet die Karte für kalte Wandecken: Aus Innen- und Außentemperatur schätzt sie die Oberflächentemperatur der Wand (Temperaturfaktor 0,8; DIN 4108-2 verlangt mindestens 0,7) und meldet, wenn die Luft dort 80 % erreicht. Ohne Außentemperatur gilt: dauerhaft über 70 %.
- **Lohnt sich Lüften?** Die Karte rechnet die Außenluft auf Raumtemperatur um und zeigt, welche Feuchte die Frischluft im Raum hätte. Im Winter ist das fast immer wenig – gut gegen feuchte Luft, schlecht für einen ohnehin trockenen Raum. An schwülen Sommertagen sagt die Karte, dass Lüften kaum etwas bringt.
- **Kurze Ausschläge zählen nicht.** Bewertet wird die Feuchte der letzten halben Stunde: Nach dem Duschen meldet das Bad erst, wenn es feucht bleibt.

Die Außenluft kommt von der ersten Wetter-Entität. Besser ist ein eigener Außenfühler: Dann den Feuchtefühler eintragen; die Temperatur findet die Karte am selben Gerät, wenn sie gleich benannt ist (`…_humidity` → `…_temperature`) oder es dort nur einen Temperaturfühler gibt, sonst `outdoor_temperature` angeben.

In der Kopfzeile stehen die Räume, die gelüftet werden sollten, und die zu trockenen. In den Einzelheiten stehen Taupunkt, Außenluft und eine Empfehlung in Worten.

## Einbau

### Marketplace (ab Home Assistant 2026.11) oder HACS

[![Im Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=raumwaerme-card&category=plugin)

1. **Einstellungen → Marketplace** öffnen (ältere Fassungen: HACS).
2. **Per Link hinzufügen** wählen (HACS: *Benutzerdefinierte Repositories*) und `orohde/raumwaerme-card` eintragen, Typ *Dashboard*.
3. **Raumwaerme Card** installieren und den Browser neu laden.

### Von Hand

1. `raumwaerme-card.js` nach `/config/www/` kopieren.
2. Unter **Einstellungen → Dashboards → Ressourcen** die Adresse `/local/raumwaerme-card.js?v=1` als *JavaScript-Modul* eintragen.
3. Nach jeder Aktualisierung die Zahl hinter `?v=` erhöhen, sonst behält der Browser die alte Datei bis zu einem Monat.

Danach die Karte **Raumwaerme Card** ins Dashboard setzen. Sie läuft sofort; der Dialog wird gebraucht, um Räume zu ordnen, Flächen einzutragen oder einem Raum Fühler und Ventil zuzuordnen.

Die Karte mag es breit. In einer Abschnitts-Ansicht passt sie am besten über die volle Breite; ab etwa 860 Bildpunkten stehen die Einzelheiten des Raums neben den Kacheln.

## Wunschtemperatur über einen Helfer

Viele Heizungen senken nachts ab oder werden von einer Automation gesteuert. Dann ist das Soll am Thermostat nicht das, was man sich wünscht, sondern das, was die Automation gerade eingestellt hat – und wer dort von Hand verstellt, wird beim nächsten Lauf überschrieben.

Für diesen Fall lässt sich je Raum ein Helfer eintragen (`input_number` oder `number`), der die Wunschtemperatur hält. Plus und Minus verstellen dann den Helfer statt das Thermostat. Die Kachel zeigt weiter das Soll, auf das das Thermostat gerade regelt; weichen beide voneinander ab, stehen in den Einzelheiten beide Werte.

Die Automation, die den Helfer ans Thermostat weitergibt, gehört nicht zur Karte.

## Konfiguration

Bis auf den Grundriss lässt sich alles im Dialog einstellen. Als YAML:

```yaml
type: custom:raumwaerme-card
```

Das ist eine vollständige Konfiguration. Mit dem, was man meist braucht:

```yaml
type: custom:raumwaerme-card
ignore:                                # keine Räume
  - climate.waermepumpe_heizkreis
areas:                                 # Räume ohne Thermostat, nur Messwert
  - kueche
header:                                # Werte in der Kopfzeile
  - entity: sensor.aussentemperatur
    name: Außen
  - sensor.vorlauftemperatur
floor_order: [erdgeschoss, obergeschoss, keller]
room_order: [wohnzimmer, kueche, buero, gaeste_wc]
view: area                             # Ansicht beim ersten Öffnen
rooms:
  wohnzimmer:
    sqm: 40
  buero:
    sqm: 20
    setpoint: input_number.wunsch_buero
    duty: sensor.buero_ventil_offen_24h
  gaeste_wc:
    name: WC
    sqm: 4
    sensor:
      - sensor.gaeste_wc_raumfuehler
    valve: switch.gaeste_wc_ventil
    extras:
      - binary_sensor.gaeste_wc_fenster
```

Der Schlüssel unter `rooms` ist die Kennung des Bereichs (zu finden unter **Einstellungen → Bereiche**, im Dialog trägt die Karte sie selbst ein). Hat ein Bereich mehrere Thermostate, ist der Schlüssel die Entität des Thermostats.

### Alle Einstellungen

| Einstellung | Vorgabe | Bedeutung |
|---|---|---|
| `title` | – | Überschrift vor der Zahl der heizenden Räume |
| `ignore` | `[]` | Thermostate, die wegbleiben sollen |
| `label` | `[]` | Nur Thermostate mit diesem Etikett; leer: alle |
| `areas` | `[]` | Bereiche ohne Thermostat, die zusätzlich als Raum erscheinen (nur Messwert) |
| `header` | `[]` | Entitäten für die Kopfzeile; als Kennung oder als `entity` mit eigenem `name` |
| `tolerance` | `1` | Abweichung vom Soll in Kelvin, ab der ein Raum markiert wird |
| `hours` | `24` | Zeitraum des Verlaufs beim Öffnen: `24`, `72` oder `168` |
| `view` | – | Ansicht beim ersten Öffnen: `tiles`, `area` oder `plan`. Leer: nach Größe, wenn Flächen eingetragen sind, sonst Grundriss, wenn Umrisse da sind, sonst Kacheln |
| `floor_order` | `[]` | Reihenfolge der Etagen (Kennungen); sonst nach Ebene |
| `room_order` | `[]` | Reihenfolge der Räume; sonst nach Name |
| `rooms` | `{}` | Einstellungen je Raum, siehe unten |
| `outlines` | `[]` | Flächen im Grundriss, die kein beheizter Raum sind, siehe unten |
| `humidity_advice` | `true` | Luftfeuchte bewerten und Empfehlungen geben |
| `outdoor` | erste Wetter-Entität | Außenluft: `weather`-Entität oder Feuchtefühler; `false` schaltet den Vergleich ab |
| `outdoor_temperature` | – | Außentemperatur, wenn der Feuchtefühler keine eigene hat |
| `humidity_low` | `35` | Unter diesem Wert in % gilt ein Raum als trocken |
| `humidity_high` | `60` | Über diesem Wert in % gilt ein Raum als feucht |
| `wall_factor` | `0.8` | Temperaturfaktor der kältesten Wandstelle für die Schimmelgefahr (nur YAML); kleiner = vorsichtiger |

### Je Raum

| Einstellung | Bedeutung |
|---|---|
| `name` | Anderer Name als der des Bereichs |
| `sqm` | Fläche in m², für die Ansicht „Nach Größe“ |
| `setpoint` | Helfer für die Wunschtemperatur (`input_number` oder `number`) |
| `sensor` | Weitere Temperaturfühler im Raum; einer oder eine Liste |
| `humidity` | Fühler für die Luftfeuchte, wenn die Karte den falschen findet |
| `valve` | Ventil oder Stellantrieb; `on`, `open` oder eine Zahl über null gilt als offen |
| `duty` | Sensor in Prozent für den Anteil „Ventil offen“ über 24 Stunden |
| `step` | Schrittweite von Plus und Minus; sonst die des Thermostats oder Helfers |
| `extras` | Weitere Entitäten, die in den Einzelheiten des Raums stehen |
| `shape` | Umriss für den Grundriss: Liste von Punkten `[x, y]` |
| `label` | Stelle der Beschriftung im Grundriss als `[x, y]`; sonst der Schwerpunkt der Fläche |

`step`, `shape` und `label` stehen nicht im Dialog. Der Dialog lässt sie unberührt.

### Grundriss

```yaml
type: custom:raumwaerme-card
rooms:
  wohnzimmer:
    shape: [[0, 4], [8, 4], [8, 9], [0, 9]]
  kueche:
    shape: [[8, 2], [12, 2], [12, 5], [8, 5]]
outlines:
  - floor: erdgeschoss
    name: Flur
    shape: [[5, 0], [8, 0], [8, 4], [5, 4]]
```

- Die Punkte laufen einmal um den Raum herum; der letzte Punkt wird mit dem ersten verbunden. Die x-Achse zeigt nach rechts, die y-Achse nach unten.
- Jede Etage wird für sich gezeichnet und auf die Breite der Karte gebracht. Der Maßstab darf sich also von Etage zu Etage unterscheiden, innerhalb einer Etage nicht.
- `outlines` zeichnet Flächen ohne Thermostat blasser und ohne Werte, etwa Flur oder Abstellraum. `floor` ist die Kennung der Etage.

## Ein paar ehrliche Anmerkungen

- Die Karte regelt nichts. Sie zeigt an und verstellt eine Temperatur; Absenkung, Zeitpläne und Fensterlogik bleiben Sache der Heizung oder eigener Automationen.
- „Heizt“ ist so gut wie das, was das Thermostat meldet. Liefert es kein `hvac_action` und ist kein Ventil eingetragen, bleibt die Kachel grau, auch wenn der Raum heizt.
- Ist ein Thermostat ausgeschaltet, lässt sich seine Temperatur an der Karte nicht verstellen.
- Der Anteil „heizt“ im Verlauf wird aus dem aufgezeichneten Verlauf des Thermostats oder Ventils gerechnet. Home Assistant bewahrt diesen in der Vorgabe zehn Tage auf.
- Der Balken „Ventil offen, 24 h“ braucht einen eigenen Sensor, zum Beispiel aus der Integration *History Stats*. Die Karte rechnet ihn nicht selbst.
- In der Ansicht nach Größe sind die Kacheln nicht maßstäblich, sondern gedämpft, und kleine Räume werden auf eine lesbare Mindestgröße gehoben.
- Die Feuchte-Empfehlung ist eine Faustregel. Wie kalt eine Ecke wirklich wird, hängt von Dämmung und Möbeln ab; bei Altbauten mit Wärmebrücken lohnt ein kleinerer `wall_factor`.
- Die gemerkte Ansicht gilt je Browser. Wird `view` in der Karte geändert, gilt wieder die neue Vorgabe.

## Hinweise

- Die Karte folgt den Zuständen sofort. Der Verlauf wird beim Öffnen eines Raums geholt und fünf Minuten behalten.
- Neue Thermostate erscheinen ohne Neuladen, sobald sie einen Bereich haben.
- Sie hat keine Abhängigkeiten und braucht keinen Build: eine einzige JavaScript-Datei.

## Lizenz

MIT.
