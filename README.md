# Raumwaerme Card

A dashboard card for Home Assistant that shows **every heated room on one page**: how warm it is, how warm it should be and whether the room is heating right now. The card builds itself from the thermostats, areas and floors Home Assistant already knows. *Raumwärme* is German for “room heat”.

*Deutsch: [README.de.md](README.de.md)* · Website: [worldgate.de](https://worldgate.de/en/home-assistant-en/)

![The rooms of two floors as tiles whose size follows the floor area; on the right the details of one room with its history](docs/card-en.png)

## Why?

A house with underfloor heating quickly has ten or fifteen thermostats. Putting each of them on the dashboard as a tile of its own gives a long page on which the one question gets lost: where is something off right now? This card shows all rooms together, highlights what is heating and what deviates from its target, and picks up every new thermostat by itself.

And because a room with underfloor heating answers hours late, the history is part of it: a tap on the room shows actual and target temperature and the heating periods of the last day or week.

## What it shows

**The header**

- How many rooms are heating right now.
- The room that is furthest below its target.
- Optionally more values, such as outside and flow temperature.

**One tile per room**

- The measured temperature, and below it the target. If the room reports humidity, it is shown next to it – in colour when it is too dry or too humid.
- While the room is heating, the tile turns warm and shows a flame.
- If the room deviates from its target by more than the tolerance, the tile gets a stripe on the left: blue for too cold, red for too warm, with the deviation in kelvin.
- If a sensor for the share of “valve open” is set, a thin bar at the bottom shows how much the room has been heating over the last 24 hours.
- The rooms are grouped by floor.

**A single room**

A tap on a tile opens the room – on wide screens to the right of the tiles, on a phone directly below the tile:

- The wanted temperature with plus and minus. The value is only sent once the tapping has stopped.
- More temperature sensors in the room, humidity, valve, mode.
- The history over 24 hours, 3 days or 7 days: actual, target, a second sensor, and as a band the periods of heating with their share of the time.
- Optionally more switches and values that belong to the room, such as a window contact.

Pressing and holding instead of tapping opens the usual Home Assistant dialog.

## Three views

At the top right of the card there are up to three small buttons. They switch between the views; the card remembers the choice per browser.

| View | What it shows | What it needs |
|---|---|---|
| **Tiles** | All rooms at the same size in a grid | nothing |
| **By size** | One block per floor; the area of each tile follows the floor area of the room | the floor area of the rooms in m² |
| **Floor plan** | The rooms as shapes in their real position | an outline per room |

Without any of this there are only the tiles, and the buttons are not shown. As soon as one room has a floor area, “By size” appears; as soon as one room has an outline, “Floor plan” appears.

**By size.** The floor area is entered per room in the editor. The tiles are damped on purpose: a living room of 40 m² is clearly larger than a bathroom of 5 m², but not eight times as large – otherwise the bathroom could no longer be read. A room without a value counts as a medium-sized room. The order is the one set in the editor.

![On a phone the rooms in the view by size stand two abreast](docs/card-narrow-en.png)

**Floor plan.** The outlines are lists of points and are written in YAML (see below). Any unit will do, as long as it is the same within one floor. Rooms without an outline are shown as tiles below the plan.

![The floor plan view: two floors with the rooms as shapes](docs/card-plan-en.png)

Also: German and English, following the language set in Home Assistant. A visual editor – YAML is only needed for the floor plan.

## What the card finds

Without any configuration the card takes every thermostat (`climate` entity) that is not hidden:

- **The room** is the area the thermostat or its device is assigned to. The tile is named after the area.
- **The floor** is the floor of that area. Floors are sorted by their level unless set otherwise.
- If an area has **several thermostats**, each gets a tile of its own, named after the thermostat.
- **“Heating”** is read from `hvac_action: heating`. If a valve is set for the room, the valve is used instead.
- **Humidity** comes from the thermostat, otherwise from a humidity sensor on the same device as the room sensor, otherwise from the first humidity sensor of the area.

Thermostats that are not rooms – such as the heating circuits of a heat pump – can be left out in the editor. Rooms without a thermostat can be added; they only show the reading of the first temperature sensor in the area.

## Humidity and airing out

If a room reports humidity, the card rates it:

- **dry** below 35 %, **humid** above 60 % (both adjustable), and **too humid** when there is a mould risk.
- **Mould risk** is worked out for cold wall corners: from indoor and outdoor temperature the card estimates the surface temperature of the wall (temperature factor 0.8; DIN 4108-2 requires at least 0.7) and reports when the air there reaches 80 %. Without an outdoor temperature: above 70 % for a while.
- **Does airing out help?** The card warms the outdoor air up to room temperature and shows the humidity the fresh air would have in the room. In winter that is almost always low – good against humid air, bad for a room that is already dry. On muggy summer days the card says that airing out does little.
- **Short peaks do not count.** The rating uses the humidity of the last half hour: after a shower the bathroom only reports if it stays humid.

The outdoor air comes from the first weather entity. An outdoor sensor of your own is better: set its humidity sensor; the card finds the temperature on the same device if it is named alike (`…_humidity` → `…_temperature`) or is the only temperature sensor there, otherwise set `outdoor_temperature`.

The header lists the rooms that should be aired out and the ones that are too dry. The room details show dew point, outdoor air and a recommendation in words.

## Installation

### Marketplace (Home Assistant 2026.11 and later) or HACS

[![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=raumwaerme-card&category=plugin)

1. Open **Settings → Marketplace** (older versions: HACS).
2. Choose **Add from link** (HACS: *Custom repositories*) and enter `orohde/raumwaerme-card`, type *Dashboard*.
3. Install **Raumwaerme Card** and reload the browser.

### By hand

1. Copy `raumwaerme-card.js` to `/config/www/`.
2. Under **Settings → Dashboards → Resources** add `/local/raumwaerme-card.js?v=1` as a *JavaScript module*.
3. Increase the number after `?v=` after every update, otherwise the browser keeps the old file for up to a month.

Then add the **Raumwaerme Card** to a dashboard. It works straight away; the editor is needed to sort rooms, enter floor areas or assign sensors and a valve to a room.

The card likes to be wide. In a sections view it fits best across the full width; from about 860 pixels the details of a room are shown next to the tiles.

## Wanted temperature through a helper

Many heating systems lower the temperature at night or are driven by an automation. The target at the thermostat is then not what you want, but what the automation has just set – and whatever you change there by hand is overwritten on the next run.

For this case a helper (`input_number` or `number`) that holds the wanted temperature can be set per room. Plus and minus then change the helper instead of the thermostat. The tile still shows the target the thermostat is currently working towards; if the two differ, the details show both values.

The automation that passes the helper on to the thermostat is not part of the card.

## Configuration

Everything except the floor plan can be set in the visual editor. As YAML:

```yaml
type: custom:raumwaerme-card
```

That is a complete configuration. With what is needed most often:

```yaml
type: custom:raumwaerme-card
ignore:                                # not rooms
  - climate.heat_pump_circuit
areas:                                 # rooms without a thermostat, reading only
  - kitchen
header:                                # values in the header
  - entity: sensor.outside_temperature
    name: Outside
  - sensor.flow_temperature
floor_order: [ground_floor, first_floor, basement]
room_order: [living_room, kitchen, office, guest_wc]
view: area                             # view when first opened
rooms:
  living_room:
    sqm: 40
  office:
    sqm: 20
    setpoint: input_number.wanted_office
    duty: sensor.office_valve_open_24h
  guest_wc:
    name: WC
    sqm: 4
    sensor:
      - sensor.guest_wc_room_sensor
    valve: switch.guest_wc_valve
    extras:
      - binary_sensor.guest_wc_window
```

The key under `rooms` is the ID of the area (found under **Settings → Areas**; the editor fills it in for you). If an area has several thermostats, the key is the entity of the thermostat.

### All options

| Option | Default | Meaning |
|---|---|---|
| `title` | – | Title in front of the number of rooms heating |
| `ignore` | `[]` | Thermostats to leave out |
| `label` | `[]` | Only thermostats with this label; empty: all |
| `areas` | `[]` | Areas without a thermostat that are shown as a room as well (reading only) |
| `header` | `[]` | Entities for the header; as an ID or as `entity` with a `name` of your own |
| `tolerance` | `1` | Deviation from the target in kelvin that marks a room |
| `hours` | `24` | Period of the history when opening: `24`, `72` or `168` |
| `view` | – | View when first opened: `tiles`, `area` or `plan`. Empty: by size if floor areas are set, otherwise the floor plan if there are outlines, otherwise tiles |
| `floor_order` | `[]` | Order of the floors (IDs); otherwise by level |
| `room_order` | `[]` | Order of the rooms; otherwise by name |
| `rooms` | `{}` | Options per room, see below |
| `outlines` | `[]` | Shapes in the floor plan that are not heated rooms, see below |
| `humidity_advice` | `true` | Rate the humidity and give advice |
| `outdoor` | first weather entity | Outdoor air: a `weather` entity or a humidity sensor; `false` turns the comparison off |
| `outdoor_temperature` | – | Outdoor temperature, if the humidity sensor has none of its own |
| `humidity_low` | `35` | Below this value in % a room counts as dry |
| `humidity_high` | `60` | Above this value in % a room counts as humid |
| `wall_factor` | `0.8` | Temperature factor of the coldest wall spot for the mould risk (YAML only); lower = more cautious |

### Per room

| Option | Meaning |
|---|---|
| `name` | A name other than that of the area |
| `sqm` | Floor area in m², for the “By size” view |
| `setpoint` | Helper for the wanted temperature (`input_number` or `number`) |
| `sensor` | More temperature sensors in the room; one or a list |
| `humidity` | Humidity sensor, if the card finds the wrong one |
| `valve` | Valve or actuator; `on`, `open` or a number above zero counts as open |
| `duty` | Sensor in percent for the share of “valve open” over 24 hours |
| `step` | Step of plus and minus; otherwise that of the thermostat or helper |
| `extras` | More entities shown in the details of the room |
| `shape` | Outline for the floor plan: a list of points `[x, y]` |
| `label` | Position of the text in the floor plan as `[x, y]`; otherwise the centroid of the shape |

`step`, `shape` and `label` are not in the editor. The editor leaves them untouched.

### Floor plan

```yaml
type: custom:raumwaerme-card
rooms:
  living_room:
    shape: [[0, 4], [8, 4], [8, 9], [0, 9]]
  kitchen:
    shape: [[8, 2], [12, 2], [12, 5], [8, 5]]
outlines:
  - floor: ground_floor
    name: Hall
    shape: [[5, 0], [8, 0], [8, 4], [5, 4]]
```

- The points run once around the room; the last point is joined to the first. The x axis points to the right, the y axis downwards.
- Each floor is drawn separately and scaled to the width of the card. The scale may therefore differ from floor to floor, but not within a floor.
- `outlines` draws shapes without a thermostat paler and without values, such as a hall or a storage room. `floor` is the ID of the floor.

## A few honest remarks

- The card does not control anything. It displays values and changes one temperature; night setback, schedules and window logic remain the job of the heating system or of your own automations.
- “Heating” is only as good as what the thermostat reports. If it provides no `hvac_action` and no valve is set, the tile stays grey even while the room is heating.
- While a thermostat is switched off, its temperature cannot be changed from the card.
- The share of “heating” in the history is calculated from the recorded history of the thermostat or valve. By default Home Assistant keeps this for ten days.
- The bar “valve open, 24 h” needs a sensor of its own, for example from the *History Stats* integration. The card does not calculate it.
- In the view by size the tiles are not to scale but damped, and small rooms are raised to a readable minimum size.
- The humidity advice is a rule of thumb. How cold a corner really gets depends on insulation and furniture; in old buildings with thermal bridges a lower `wall_factor` is worth it.
- The remembered view applies per browser. If `view` is changed in the card, the new default applies again.

## Notes

- The card follows the states immediately. The history is fetched when a room is opened and kept for five minutes.
- New thermostats appear without reloading as soon as they have an area.
- It has no dependencies and needs no build step: a single JavaScript file.

## License

MIT.
