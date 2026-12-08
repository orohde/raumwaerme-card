/*
 * Raumwaerme Card for Home Assistant
 *
 * Every heated room of the house on one page. The card builds itself from what
 * Home Assistant already knows: each thermostat (climate entity) is a room,
 * named after its area and grouped by floor. A tile shows the measured and the
 * wanted temperature and whether the room is being heated right now.
 *
 * Tap a room for the details: change the wanted temperature, see a second
 * sensor, the valve, and a chart of the last day or week. That chart matters
 * with underfloor heating, where a room answers many hours late.
 *
 * License: MIT
 */

const VERSION = "2026.12.10";

const DEFAULTS = {
  title: "",
  label: [],
  ignore: [],
  areas: [],
  header: [],
  tolerance: 1,
  hours: 24,
  floor_order: [],
  room_order: [],
  rooms: {},
  view: "",
  outlines: [],
  outdoor: "",
  outdoor_temperature: "",
  humidity_low: 35,
  humidity_high: 60,
  humidity_advice: true,
  wall_factor: 0.8,
};

const NONE = "__none";
const HEAT = "#ff8a3d";
const COLD = "#4aa3ff";
const WARM = "#ff7043";
const DRY = "#d9a441";
const RANGES = [24, 72, 168];
const BAD = ["unavailable", "unknown"];
const OPEN_STATES = ["on", "open", "opening", "heat", "heating"];

/* Texte: Deutsch, sonst Englisch */
const I18N = {
  de: {
    count: "{on} von {all} Räumen heizen", none_heating: "Kein Raum heizt", coldest: "{name} {k} K unter Soll",
    target: "Soll", wish: "Wunsch", target_now: "Soll am Thermostat gerade", measured: "nur Messwert", off: "aus", heating: "heizt", idle: "hält", unavailable: "nicht erreichbar",
    other_floor: "Weitere", sensor: "Raumfühler", humidity: "Luftfeuchte", valve: "Ventil", valve_open: "offen", valve_closed: "zu",
    duty: "Ventil offen, 24 h", duty_range: "Heizt im Zeitraum", mode: "Betriebsart", actual: "Ist",
    modes: { auto: "Automatik", heat: "Heizen", off: "Aus", cool: "Kühlen", heat_cool: "Heizen/Kühlen" },
    r24: "24 h", r72: "3 Tage", r168: "7 Tage", loading: "Verlauf wird geladen …", no_history: "Kein Verlauf vorhanden.",
    view_tiles: "Kacheln", view_area: "Nach Größe", view_plan: "Grundriss", view_auto: "Automatisch", close: "Schließen", warmer: "Wärmer", colder: "Kälter", extras: "In diesem Raum",
    empty: "Keine Thermostate gefunden. Hat ein Thermostat einen Raum?",
    description: "Alle beheizten Räume auf einer Seite: Ist, Soll und ob gerade geheizt wird. Antippen zeigt Verlauf, Ventil und den Regler. Baut sich aus Thermostaten und Räumen selbst auf.",
    labels: {
      title: "Überschrift (optional)",
      label: "Nur Thermostate mit diesem Etikett (leer = alle)",
      ignore: "Diese Thermostate weglassen (z. B. Heizkreise der Wärmepumpe)",
      areas: "Räume ohne Thermostat zusätzlich zeigen (nur Messwert)",
      header: "Werte in der Kopfzeile",
      tolerance: "Abweichung vom Soll, ab der ein Raum markiert wird (K)",
      hours: "Verlauf beim Öffnen",
      view: "Ansicht beim ersten Öffnen",
      sqm: "Fläche in m² (für die Ansicht „Nach Größe“)",
      name: "Anderer Name (optional)",
      setpoint: "Regler für die Wunschtemperatur (statt direkt am Thermostat)",
      sensor: "Weitere Temperaturfühler im Raum",
      humidity: "Fühler für die Luftfeuchte (sonst Thermostat oder Raumfühler)",
      valve: "Ventil oder Stellantrieb (an = offen)",
      duty: "Anteil „Ventil offen“ über 24 h (Sensor in %)",
      extras: "Weitere Schalter und Werte in diesem Raum",
      outdoor: "Außenluft für die Lüftungsempfehlung: Wetter oder Feuchtefühler (leer = erstes Wetter)",
      outdoor_temperature: "Außentemperatur, falls der Feuchtefühler keine eigene hat",
      humidity_low: "Zu trocken unter (%)",
      humidity_high: "Zu feucht über (%)",
      humidity_advice: "Luftfeuchte bewerten und Empfehlungen geben",
    },
    order_head: "Reihenfolge", order_hint: "Etagen und die Räume darin mit den Pfeilen sortieren. Die Reihenfolge gilt für Kacheln und für die Ansicht nach Größe.",
    rooms_head: "Räume", rooms_hint: "Je Raum: anderer Name, Fläche, Regler für die Wunschtemperatur, zweiter Fühler, Ventil.",
    up: "Nach oben", down: "Nach unten",
    dew: "Taupunkt", outdoor: "Außenluft", lv_ok: "gut", lv_dry: "trocken", lv_wet: "feucht", lv_mould: "zu feucht",
    head_vent: "Lüften: {names}", head_wet: "Zu feucht: {names}", head_dry: "Zu trocken: {names}",
    say_dry: "Die Luft ist trocken.", say_wet: "Die Luft ist feucht.",
    say_mould: "Schimmelgefahr in kalten Ecken: an der Wand etwa {wall} % Feuchte.", say_mould_plain: "Schimmelgefahr: dauerhaft über 70 % Feuchte.",
    vent_good: "Stoßlüften lohnt sich, Frischluft hätte hier nur {fresh} %.",
    vent_poor: "Lüften bringt gerade wenig, Außenluft hätte hier {fresh} %. Hilft es nicht, hilft ein Luftentfeuchter.",
    vent_plain: "Kurz und kräftig lüften, 5 bis 10 Minuten.",
    dry_bad: "Langes Lüften trocknet weiter aus, Frischluft hätte hier nur {fresh} %. Pflanzen oder ein Luftbefeuchter helfen.",
    dry_good: "Lüften hilft, Frischluft hätte hier {fresh} %.",
    dry_plain: "Pflanzen oder ein Luftbefeuchter helfen.",
  },
  en: {
    count: "{on} of {all} rooms heating", none_heating: "No room is heating", coldest: "{name} {k} K below target",
    target: "Target", wish: "Wanted", target_now: "Thermostat target right now", measured: "reading only", off: "off", heating: "heating", idle: "holding", unavailable: "unavailable",
    other_floor: "Other", sensor: "Room sensor", humidity: "Humidity", valve: "Valve", valve_open: "open", valve_closed: "closed",
    duty: "Valve open, 24 h", duty_range: "Heating in this period", mode: "Mode", actual: "Actual",
    modes: { auto: "Auto", heat: "Heat", off: "Off", cool: "Cool", heat_cool: "Heat/cool" },
    r24: "24 h", r72: "3 days", r168: "7 days", loading: "Loading history …", no_history: "No history available.",
    view_tiles: "Tiles", view_area: "By size", view_plan: "Floor plan", view_auto: "Automatic", close: "Close", warmer: "Warmer", colder: "Colder", extras: "In this room",
    empty: "No thermostats found. Does a thermostat have an area?",
    description: "Every heated room on one page: actual, target and whether it is heating right now. Tap for history, valve and the setpoint. Builds itself from thermostats and areas.",
    labels: {
      title: "Title (optional)",
      label: "Only thermostats with this label (empty = all)",
      ignore: "Leave out these thermostats (e.g. heat pump circuits)",
      areas: "Also show rooms without a thermostat (reading only)",
      header: "Values in the header",
      tolerance: "Deviation from target that marks a room (K)",
      hours: "History when opening",
      view: "View when first opened",
      sqm: "Floor area in m² (for the “By size” view)",
      name: "Another name (optional)",
      setpoint: "Helper for the wanted temperature (instead of the thermostat itself)",
      sensor: "More temperature sensors in the room",
      humidity: "Humidity sensor (otherwise thermostat or room sensor)",
      valve: "Valve or actuator (on = open)",
      duty: "Share of “valve open” over 24 h (sensor in %)",
      extras: "More switches and values in this room",
      outdoor: "Outdoor air for the airing advice: weather or humidity sensor (empty = first weather entity)",
      outdoor_temperature: "Outdoor temperature, if the humidity sensor has none of its own",
      humidity_low: "Too dry below (%)",
      humidity_high: "Too humid above (%)",
      humidity_advice: "Rate the humidity and give advice",
    },
    order_head: "Order", order_hint: "Sort floors and the rooms in them with the arrows. The order applies to the tiles and to the view by size.",
    rooms_head: "Rooms", rooms_hint: "Per room: another name, floor area, helper for the wanted temperature, second sensor, valve.",
    up: "Move up", down: "Move down",
    dew: "Dew point", outdoor: "Outdoor air", lv_ok: "good", lv_dry: "dry", lv_wet: "humid", lv_mould: "too humid",
    head_vent: "Air out: {names}", head_wet: "Too humid: {names}", head_dry: "Too dry: {names}",
    say_dry: "The air is dry.", say_wet: "The air is humid.",
    say_mould: "Mould risk in cold corners: about {wall} % humidity at the wall.", say_mould_plain: "Mould risk: above 70 % humidity for a while.",
    vent_good: "Airing out pays off, fresh air would be only {fresh} % in here.",
    vent_poor: "Airing out does little right now, outdoor air would be {fresh} % in here. If that does not help, a dehumidifier will.",
    vent_plain: "Open the windows wide for 5 to 10 minutes.",
    dry_bad: "Long airing dries the room further, fresh air would be only {fresh} % in here. Plants or a humidifier help.",
    dry_good: "Airing out helps, fresh air would be {fresh} % in here.",
    dry_plain: "Plants or a humidifier help.",
  },
};

const langOf = (hass) => {
  const l = (hass && (hass.locale?.language || hass.language)) || "en";
  return String(l).toLowerCase().startsWith("de") ? "de" : "en";
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ""));
const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};
/* Luftfeuchte nach Magnus: Sättigungsdruck in hPa, absolute Feuchte in g/m³, Taupunkt in °C */
const satP = (tc) => 6.112 * Math.exp((17.62 * tc) / (243.12 + tc));
const absHum = (tc, rh) => (216.7 * (rh / 100) * satP(tc)) / (273.15 + tc);
const rhAt = (ah, tc) => Math.min(100, ((ah * (273.15 + tc)) / (216.7 * satP(tc))) * 100);
const dewPoint = (tc, rh) => { const g = Math.log(Math.max(1, rh) / 100) + (17.62 * tc) / (243.12 + tc); return (243.12 * g) / (17.62 - g); };
const isF = (u) => /F/i.test(String(u || ""));
const toC = (v, u) => (v == null ? null : isF(u) ? ((v - 32) * 5) / 9 : v);
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const eid = (e) => (typeof e === "string" ? e : e && e.entity);

/* Umriss: Liste aus [x, y] oder {x, y}, Einheit beliebig */
const pointsOf = (v) => {
  const p = Array.isArray(v) ? v.map((q) => (Array.isArray(q) ? [num(q[0]), num(q[1])] : [num(q && q.x), num(q && q.y)])).filter((q) => q[0] != null && q[1] != null) : [];
  return p.length >= 3 ? p : null;
};
const boxOf = (p) => {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
};
/* Flächenschwerpunkt – dort steht die Beschriftung */
const centerOf = (p) => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-9) { const b = boxOf(p); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
  return [cx / (3 * a), cy / (3 * a)];
};

const areaOf = (h, id) => {
  const e = h.entities && h.entities[id];
  if (!e) return null;
  return e.area_id || (e.device_id && h.devices && h.devices[e.device_id] && h.devices[e.device_id].area_id) || null;
};

/* Räume und Etagen aus Home Assistant lesen – Karte und Dialog nutzen dasselbe */
function buildModel(h, c) {
  const ents = h.entities || {}, areas = h.areas || {}, floors = h.floors || {};
  const labels = list(c.label);
  const ignore = new Set(list(c.ignore));
  const cfgRooms = c.rooms || {};
  const byArea = {};
  for (const id in ents) {
    if (!id.startsWith("climate.")) continue;
    const e = ents[id];
    if (e.hidden || ignore.has(id) || !h.states[id]) continue;
    if (labels.length && !(e.labels || []).some((l) => labels.includes(l))) continue;
    const a = areaOf(h, id) || NONE;
    (byArea[a] = byArea[a] || []).push(id);
  }
  const fname = (id) => (h.states[id] && h.states[id].attributes.friendly_name) || id;
  const rooms = [];
  for (const a in byArea) {
    const ids = byArea[a].sort();
    const single = ids.length === 1 && a !== NONE;
    for (const id of ids) {
      rooms.push({ id: single ? a : id, area: a === NONE ? null : a, climate: id, auto: single ? areas[a]?.name || a : fname(id) });
    }
  }
  for (const a of list(c.areas)) {
    if (areas[a] && !byArea[a]) rooms.push({ id: a, area: a, climate: null, auto: areas[a].name });
  }
  /* Räume ohne Thermostat: den ersten Temperaturfühler des Raums nehmen */
  const autoSensor = {};
  if (rooms.some((r) => !r.climate && !(cfgRooms[r.id] || {}).sensor)) {
    for (const id of Object.keys(ents).sort()) {
      if (!id.startsWith("sensor.")) continue;
      const e = ents[id], s = h.states[id];
      if (!s || e.hidden || e.entity_category || s.attributes.device_class !== "temperature") continue;
      const a = areaOf(h, id);
      if (a && !autoSensor[a]) autoSensor[a] = id;
    }
  }
  /* Luftfeuchte: Geschwister-Fühler am selben Gerät, sonst der erste im Raum */
  const humDev = {}, humArea = {};
  for (const id of Object.keys(ents).sort()) {
    if (!id.startsWith("sensor.")) continue;
    const e = ents[id], s = h.states[id];
    if (!s || e.hidden || e.entity_category || s.attributes.device_class !== "humidity") continue;
    if (e.device_id && !humDev[e.device_id]) humDev[e.device_id] = id;
    const a = areaOf(h, id);
    if (a && !humArea[a]) humArea[a] = id;
  }
  /* Außenluft für die Lüftungsempfehlung: gewählt, sonst die erste Wetter-Entität mit Luftfeuchte */
  let outdoor = typeof c.outdoor === "string" && c.outdoor ? c.outdoor : null;
  if (!outdoor && c.outdoor !== false) outdoor = Object.keys(h.states).filter((id) => id.startsWith("weather.") && num(h.states[id].attributes.humidity) != null).sort()[0] || null;
  let outdoorTemp = typeof c.outdoor_temperature === "string" && c.outdoor_temperature ? c.outdoor_temperature : null;
  if (outdoor && !outdoor.startsWith("weather.") && !outdoorTemp) {
    const dev = ents[outdoor] && ents[outdoor].device_id;
    /* Geschwister am selben Gerät: gleich benannt („…humidity“ → „…temperature“) oder der einzige Temperaturfühler */
    const temps = dev ? Object.keys(ents).sort().filter((id) => id.startsWith("sensor.") && ents[id].device_id === dev && h.states[id] && h.states[id].attributes.device_class === "temperature") : [];
    const twin = outdoor.replace(/humidity|luftfeuchtigkeit|feuchte/i, "temperature");
    outdoorTemp = temps.find((id) => id === twin) || (temps.length === 1 ? temps[0] : null);
  }
  const out = [];
  for (const r of rooms) {
    const cfg = cfgRooms[r.id] || {};
    r.name = cfg.name || r.auto;
    r.setpoint = cfg.setpoint || null;
    r.sensors = list(cfg.sensor).filter((id) => typeof id === "string");
    if (!r.sensors.length && !r.climate && autoSensor[r.area]) r.sensors = [autoSensor[r.area]];
    r.sensor = r.sensors[0] || null;
    r.humCfg = typeof cfg.humidity === "string" && cfg.humidity ? cfg.humidity : null;
    r.humidity = r.humCfg || r.sensors.map((id) => ents[id] && humDev[ents[id].device_id]).find(Boolean) || (r.area && humArea[r.area]) || null;
    r.valve = cfg.valve || null;
    r.duty = cfg.duty || null;
    r.step = num(cfg.step);
    r.sqm = num(cfg.sqm) > 0 ? num(cfg.sqm) : null;
    r.extras = list(cfg.extras);
    r.shape = pointsOf(cfg.shape);
    r.label = Array.isArray(cfg.label) && num(cfg.label[0]) != null && num(cfg.label[1]) != null ? [num(cfg.label[0]), num(cfg.label[1])] : null;
    r.floor = (r.area && areas[r.area] && areas[r.area].floor_id) || NONE;
    if (r.climate || r.sensor) out.push(r);
  }
  const forder = list(c.floor_order), rorder = list(c.room_order);
  const pos = (arr, id) => { const i = arr.indexOf(id); return i < 0 ? 9999 : i; };
  const fids = [...new Set(out.map((r) => r.floor))];
  const level = (f) => (f === NONE ? 999 : floors[f] && floors[f].level != null ? floors[f].level : 99);
  fids.sort((a, b) => pos(forder, a) - pos(forder, b) || level(a) - level(b) || String(a).localeCompare(String(b)));
  const groups = fids.map((f) => ({
    id: f === NONE ? null : f,
    name: f === NONE ? null : (floors[f] && floors[f].name) || f,
    rooms: out.filter((r) => r.floor === f).sort((a, b) => pos(rorder, a.id) - pos(rorder, b.id) || a.name.localeCompare(b.name)),
  }));
  const outlines = list(c.outlines).map((o) => ({ floor: o && o.floor, name: (o && o.name) || "", shape: pointsOf(o && o.shape) })).filter((o) => o.shape);
  /* Räume ohne Flächenangabe zählen in der Ansicht nach Größe wie ein mittlerer Raum */
  const sizes = out.map((r) => r.sqm).filter(Boolean).sort((a, b) => a - b);
  const sqmMid = sizes.length ? sizes[Math.floor((sizes.length - 1) / 2)] : null;
  return { floors: groups, rooms: groups.flatMap((g) => g.rooms), outlines, hasPlan: out.some((r) => r.shape), hasArea: sizes.length > 0, sqmMid, outdoor, outdoorTemp };
}

const STYLE = `
  :host { display: block; }
  ha-card { padding: 16px; overflow: hidden; }
  * { box-sizing: border-box; }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
  .head .count { font-size: 1.1rem; font-weight: 500; display: flex; align-items: center; gap: 8px; }
  .head .count ha-icon { color: var(--secondary-text-color); }
  .head .count.on ha-icon { color: ${HEAT}; }
  .head .where { color: var(--secondary-text-color); font-size: 0.9rem; flex: 1 1 120px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chip { border: 1px solid var(--divider-color); border-radius: 999px; padding: 7px 14px; font-size: 0.9rem; cursor: pointer; background: none; color: var(--primary-text-color); font-family: inherit; display: inline-flex; align-items: center; gap: 6px; --mdc-icon-size: 18px; }
  .chip.sel { background: var(--secondary-background-color); border-color: var(--primary-color); }
  .chip span { color: var(--secondary-text-color); }
  .body.wide { display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 420px); column-gap: 20px; align-items: start; }
  .floor { font-size: 0.8rem; color: var(--secondary-text-color); padding: 14px 2px 6px; }
  .floor:first-child { padding-top: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 10px; grid-auto-flow: dense; }
  .tile { position: relative; overflow: hidden; border-radius: 12px; background: var(--secondary-background-color); border: 1px solid transparent; padding: 10px 12px 13px 14px; min-height: 104px; cursor: pointer; user-select: none; -webkit-user-select: none; display: flex; flex-direction: column; gap: 2px; }
  .rows > .detail { border: 1px solid var(--divider-color); border-radius: 12px; padding: 14px; margin-bottom: 10px; }
  .arow { display: flex; gap: 10px; margin-bottom: 10px; }
  .arow:last-child { margin-bottom: 0; }
  .arow > .tile, .arow > i { min-width: 0; }
  .arow > .tile { min-height: 0; }
  .arow .cr { flex-wrap: wrap; }
  .arow.lg .cur { font-size: 2.2rem; }
  .arow.lg .tile .name { font-size: 1rem; }
  .tile::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; }
  .tile.cold::before { background: ${COLD}; }
  .tile.warm::before { background: ${WARM}; }
  .tile.heat { background: linear-gradient(135deg, rgba(255, 138, 61, 0.22), rgba(255, 138, 61, 0.05)), var(--secondary-background-color); }
  .tile.sel { border-color: var(--primary-color); }
  .tile.na { opacity: 0.45; }
  .tile .top { display: flex; align-items: center; gap: 6px; --mdc-icon-size: 18px; }
  .tile .name { flex: 1; min-width: 0; font-size: 0.92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile ha-icon { color: var(--secondary-text-color); flex: none; opacity: 0.6; }
  .tile.heat ha-icon { color: ${HEAT}; opacity: 1; }
  .cur { font-size: 1.7rem; font-weight: 500; line-height: 1.2; font-variant-numeric: tabular-nums; }
  .cr { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
  .hum { display: inline-flex; align-items: center; gap: 1px; font-size: 0.8rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tile .hum ha-icon { --mdc-icon-size: 14px; opacity: 0.7; }
  .hum.dry, .row .v.dry, .air.dry, .advice.dry ha-icon { color: ${DRY}; }
  .hum.wet, .row .v.wet, .air.wet, .advice.wet ha-icon { color: ${COLD}; }
  .hum.mould, .row .v.mould, .air.mould, .advice.mould ha-icon { color: ${WARM}; }
  .tile .hum.dry ha-icon, .tile .hum.wet ha-icon, .tile .hum.mould ha-icon { opacity: 1; }
  .air { border: none; background: none; font: inherit; font-size: 0.9rem; padding: 0; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; --mdc-icon-size: 18px; white-space: nowrap; }
  .advice { display: flex; gap: 10px; align-items: flex-start; margin: 4px 0 2px; padding: 10px 12px; border-radius: 10px; background: var(--secondary-background-color); font-size: 0.9rem; line-height: 1.4; --mdc-icon-size: 20px; }
  .advice ha-icon { flex: none; margin-top: 1px; }
  .pr tspan.dry { fill: ${DRY}; }
  .pr tspan.wet { fill: ${COLD}; }
  .pr tspan.mould { fill: ${WARM}; }
  .cur small { font-size: 0.85rem; font-weight: 400; color: var(--secondary-text-color); margin-left: 3px; }
  .tile.offm .cur { opacity: 0.6; }
  .tile .sub { display: flex; justify-content: space-between; gap: 8px; margin-top: auto; font-size: 0.8rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .dv.cold { color: ${COLD}; }
  .dv.warm { color: ${WARM}; }
  .dutybar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; }
  .dutybar i { display: block; height: 100%; background: ${HEAT}; opacity: 0.85; }
  .detail { min-width: 0; }
  .body.wide > .detail { border-left: 1px solid var(--divider-color); padding: 2px 2px 2px 20px; align-self: stretch; }
  .grid > .detail { grid-column: 1 / -1; border: 1px solid var(--divider-color); border-radius: 12px; padding: 14px; }
  .dhead { display: flex; align-items: center; gap: 12px; }
  .dhead .name { font-size: 1.3rem; font-weight: 500; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dhead .sub { color: var(--secondary-text-color); font-size: 0.9rem; white-space: nowrap; }
  .dhead .sub.heat { color: ${HEAT}; }
  .icon { border: none; background: none; color: var(--secondary-text-color); cursor: pointer; padding: 6px; margin: -6px; border-radius: 50%; display: inline-flex; --mdc-icon-size: 22px; }
  .big { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 14px 0 6px; flex-wrap: wrap; }
  .big .cur { font-size: 2.4rem; cursor: pointer; }
  .set { display: flex; align-items: center; gap: 10px; }
  .set button { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--divider-color); background: var(--secondary-background-color); color: var(--primary-text-color); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; --mdc-icon-size: 22px; }
  .set button[disabled] { opacity: 0.3; cursor: default; }
  .set .tv { min-width: 4.2em; text-align: center; font-size: 1.35rem; font-weight: 500; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .set .tv small { display: block; font-size: 0.75rem; font-weight: 400; color: var(--secondary-text-color); }
  .set .tv.pend { color: ${HEAT}; }
  .row { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-top: 1px solid var(--divider-color); font-size: 0.95rem; cursor: pointer; }
  .row.plain { cursor: default; }
  .row .k { flex: 1; min-width: 0; color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row .v { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ranges { display: flex; gap: 8px; margin: 14px 0 10px; flex-wrap: wrap; }
  .ranges .chip { padding: 5px 12px; font-size: 0.85rem; }
  .chart { position: relative; height: 170px; margin-left: 34px; }
  .chart svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .chart .yl { position: absolute; left: -34px; width: 30px; text-align: right; transform: translateY(-50%); font-size: 0.7rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .xaxis { position: relative; height: 18px; margin-left: 34px; }
  .xaxis span { position: absolute; top: 2px; transform: translateX(-50%); font-size: 0.7rem; color: var(--secondary-text-color); white-space: nowrap; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 0.78rem; color: var(--secondary-text-color); margin: 6px 0 4px 34px; }
  .legend i { display: inline-block; width: 14px; height: 0; border-top: 2px solid; vertical-align: middle; margin-right: 5px; }
  .legend i.dash { border-top-style: dashed; }
  .legend i.band { height: 6px; border: none; background: ${HEAT}; border-radius: 2px; }
  .note { color: var(--secondary-text-color); font-size: 0.85rem; padding: 18px 0; }
  .h { font-size: 0.8rem; color: var(--secondary-text-color); margin: 16px 0 2px; }
  .empty { color: var(--secondary-text-color); padding: 24px 8px; }
  .views { display: inline-flex; border: 1px solid var(--divider-color); border-radius: 999px; overflow: hidden; }
  .views button { border: none; background: none; color: var(--secondary-text-color); cursor: pointer; padding: 7px 12px; display: inline-flex; --mdc-icon-size: 18px; }
  .views button.sel { background: var(--secondary-background-color); color: var(--primary-text-color); }
  .plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 8px 18px; align-items: start; }
  .plans > .detail { grid-column: 1 / -1; border: 1px solid var(--divider-color); border-radius: 12px; padding: 14px; }
  .pf .floor { padding-top: 0; }
  .pf .grid { margin-top: 10px; }
  .plan { display: block; width: 100%; height: auto; max-height: 78vh; }
  .pr polygon { fill: var(--secondary-background-color); stroke: var(--ha-card-background, var(--card-background-color, #1c1c1c)); stroke-linejoin: round; }
  .pr[data-room] { cursor: pointer; }
  .pr.heat polygon { fill: color-mix(in srgb, ${HEAT} 32%, var(--secondary-background-color)); }
  .pr.sel polygon { stroke: var(--primary-color); }
  .pr.out polygon { fill-opacity: 0.45; }
  .pr.na { opacity: 0.45; }
  .pr text { text-anchor: middle; pointer-events: none; fill: var(--primary-text-color); font-variant-numeric: tabular-nums; user-select: none; -webkit-user-select: none; }
  .pr .pn, .pr .ps { fill: var(--secondary-text-color); }
  .pr.heat .pn { fill: var(--primary-text-color); }
  .pr .pt { font-weight: 500; }
  .pr .pt.cold { fill: ${COLD}; }
  .pr .pt.warm { fill: ${WARM}; }
  .pr .pb { fill: var(--divider-color); pointer-events: none; }
  .pr .pd { fill: ${HEAT}; pointer-events: none; }
`;

class RaumwaermeCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("raumwaerme-card-editor");
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    if (!config) throw new Error("config");
    this._config = { ...DEFAULTS, ...config };
    for (const k of ["label", "ignore", "areas", "header", "room_order", "floor_order"]) this._config[k] = list(this._config[k]);
    this._config.rooms = this._config.rooms || {};
    this._config.tolerance = num(this._config.tolerance) ?? 1;
    this._hh = null;
    this._model = null;
    this._sig = "";
    this._hist = {};
    this._pending = this._pending || {};
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._render();
  }

  connectedCallback() {
    if (this._ro || typeof ResizeObserver === "undefined") return;
    this._ro = new ResizeObserver((entries) => {
      const width = entries[0].contentRect.width;
      const wide = width >= 860;
      /* die Ansicht nach Größe bricht ihre Zeilen selbst um */
      const step = Math.round(width / 24);
      if (wide !== this._wide || (step !== this._wstep && this._model && this._viewOf(this._model) === "area")) {
        this._wide = wide;
        this._w = width;
        this._wstep = step;
        this._sig = "";
        this._render();
      }
    });
    this._ro.observe(this);
    this._w = this.clientWidth || this._w;
  }

  disconnectedCallback() {
    if (this._ro) this._ro.disconnect();
    this._ro = null;
  }

  getCardSize() {
    return 10;
  }

  getGridOptions() {
    return { columns: "full", min_columns: 6, min_rows: 4 };
  }

  get _t() {
    return I18N[langOf(this._hass)];
  }

  /* ---------- Werte ---------- */

  _ensureModel() {
    const h = this._hass;
    const m = this._model;
    if (m && m.e === h.entities && m.a === h.areas && m.f === h.floors && m.d === h.devices) return m;
    this._model = { ...buildModel(h, this._config), e: h.entities, a: h.areas, f: h.floors, d: h.devices };
    return this._model;
  }

  _fmt(v, digits = 1) {
    if (v == null) return "–";
    const lang = (this._hass.locale && this._hass.locale.language) || "en";
    try {
      return new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    } catch (e) {
      return v.toFixed(digits);
    }
  }

  get _unit() {
    return (this._hass.config && this._hass.config.unit_system && this._hass.config.unit_system.temperature) || "°C";
  }

  _state(id) {
    const s = id && this._hass.states[id];
    return s && !BAD.includes(s.state) ? s : null;
  }

  _cur(r) {
    const s = this._state(r.climate);
    const v = s ? num(s.attributes.current_temperature) : null;
    if (v != null) return v;
    const x = this._state(r.sensor);
    return x ? num(x.state) : null;
  }

  /* Luftfeuchte: ausdrücklich gewählter Fühler, sonst Thermostat, sonst gefundener Fühler */
  _hum(r) {
    const own = (id) => { const s = this._state(id); const v = s ? num(s.state) : null; return v == null ? null : { v, id }; };
    if (r.humCfg) return own(r.humCfg);
    const c = this._state(r.climate);
    const v = c ? num(c.attributes.current_humidity) : null;
    if (v != null) return { v, id: r.climate };
    return r.humidity ? own(r.humidity) : null;
  }

  /* Außenluft: Wetter-Entität oder Feuchtefühler mit Temperatur, Temperatur in °C */
  _outdoor() {
    const m = this._model;
    const s = m && this._state(m.outdoor);
    if (!s) return null;
    if (m.outdoor.startsWith("weather.")) {
      const a = s.attributes, rh = num(a.humidity);
      return rh == null ? null : { id: m.outdoor, rh, t: toC(num(a.temperature), a.temperature_unit || this._unit) };
    }
    const rh = num(s.state), ts = this._state(m.outdoorTemp);
    return rh == null ? null : { id: m.outdoor, rh, t: ts ? toC(num(ts.state), ts.attributes.unit_of_measurement || this._unit) : null };
  }

  /* Feuchte der letzten halben Stunde: ein kurzer Ausschlag (Dusche, Kochen) löst nichts aus */
  _humHistory(m) {
    const c = this._hh;
    if (c && (c.loading || Date.now() - c.t < 300000)) return;
    if (this._config.humidity_advice === false || !this._hass.callWS) return;
    const ids = [...new Set(m.rooms.map((r) => this._hum(r)).filter(Boolean).map((x) => x.id))];
    if (!ids.length) return;
    const end = new Date(), start = new Date(end.getTime() - 1800000);
    const entry = (this._hh = { t: Date.now(), loading: true, data: c && c.data });
    this._hass.callWS({
      type: "history/history_during_period",
      start_time: start.toISOString(), end_time: end.toISOString(),
      entity_ids: ids, minimal_response: false, no_attributes: !ids.some((id) => id.startsWith("climate.")), significant_changes_only: false,
    }).then((res) => {
      const data = {};
      for (const id of ids) data[id] = ((res || {})[id] || []).map((e) => (id.startsWith("climate.") ? num(e.a && e.a.current_humidity) : num(e.s))).filter((v) => v != null);
      Object.assign(entry, { data, loading: false });
      this._redraw();
    }).catch(() => Object.assign(entry, { loading: false }));
  }

  /* Bewertung der Raumluft: Stufe, Taupunkt, Feuchte an kalter Wand, Frischluft auf Raumtemperatur */
  _air(r) {
    const c = this._config;
    if (c.humidity_advice === false) return null;
    const hum = this._hum(r), cur = this._cur(r);
    if (!hum) return null;
    const res = { v: hum.v, id: hum.id, level: "", dew: null, wall: null, fresh: null, out: this._outdoor() };
    const seen = (this._hh && this._hh.data && this._hh.data[hum.id]) || [];
    const lo = Math.min(hum.v, ...seen), hi = Math.max(hum.v, ...seen);
    const low = num(c.humidity_low) ?? 35, high = num(c.humidity_high) ?? 60;
    const tc = toC(cur, this._unit), out = res.out;
    if (tc != null) {
      res.dew = dewPoint(tc, hum.v);
      /* kalte Wand: Oberflächentemperatur über den Temperaturfaktor (DIN 4108-2 fordert mindestens 0,7) */
      if (out && out.t != null && out.t < tc) res.wall = rhAt(absHum(tc, lo), out.t + (num(c.wall_factor) ?? 0.8) * (tc - out.t));
      if (out && out.t != null) res.fresh = rhAt(absHum(out.t, out.rh), tc);
    }
    if (res.wall != null ? res.wall >= 80 : lo >= 70) res.level = "mould";
    else if (lo > high) res.level = "wet";
    else if (hi < low) res.level = "dry";
    return res;
  }

  /* Empfehlung in Worten */
  _advice(a) {
    const t = this._t, fr = a.fresh != null ? this._fmt(a.fresh, 0) : null;
    if (a.level === "dry") {
      if (fr == null) return `${t.say_dry} ${t.dry_plain}`;
      return `${t.say_dry} ${fill(a.fresh < a.v - 3 ? t.dry_bad : a.fresh > a.v + 5 ? t.dry_good : t.dry_plain, { fresh: fr })}`;
    }
    if (a.level !== "wet" && a.level !== "mould") return "";
    const say = a.level === "wet" ? t.say_wet : a.wall != null ? fill(t.say_mould, { wall: this._fmt(Math.min(a.wall, 100), 0) }) : t.say_mould_plain;
    return `${say} ${fr == null ? t.vent_plain : fill(this._ventGood(a) ? t.vent_good : t.vent_poor, { fresh: fr })}`;
  }

  _ventGood(a) {
    return a.fresh == null || a.fresh < a.v - 5;
  }

  /* Wunsch: der Wert, den man verstellt – eigener Regler oder das Thermostat selbst */
  _stateWish(r) {
    if (r.setpoint) {
      const s = this._state(r.setpoint);
      return s ? num(s.state) : null;
    }
    const s = this._state(r.climate);
    return s ? num(s.attributes.temperature) : null;
  }

  _wish(r) {
    const p = this._pending[r.id];
    return p ? p.value : this._stateWish(r);
  }

  /* Soll: worauf das Thermostat gerade regelt (kann vom Wunsch abweichen, etwa nachts) */
  _target(r) {
    const s = this._state(r.climate);
    const v = s ? num(s.attributes.temperature) : null;
    if (!r.setpoint) return this._pending[r.id] ? this._pending[r.id].value : v;
    return v != null ? v : this._wish(r);
  }

  _off(r) {
    const s = this._state(r.climate);
    return !!s && s.state === "off";
  }

  _open(id) {
    const s = this._state(id);
    if (!s) return null;
    const n = num(s.state);
    return n != null ? n > 0 : OPEN_STATES.includes(s.state);
  }

  _heating(r) {
    if (r.valve) return this._open(r.valve) === true;
    const s = this._state(r.climate);
    return !!s && s.attributes.hvac_action === "heating";
  }

  _dev(r) {
    const cur = this._cur(r), tar = this._target(r);
    if (cur == null || tar == null || this._off(r)) return null;
    return cur - tar;
  }

  _devClass(d) {
    if (d == null) return "";
    return d < -this._config.tolerance ? "cold" : d > this._config.tolerance ? "warm" : "";
  }

  _limits(r) {
    const s = this._hass.states[r.setpoint || r.climate];
    const a = (s && s.attributes) || {};
    const own = !!r.setpoint;
    return {
      min: num(own ? a.min : a.min_temp) ?? 5,
      max: num(own ? a.max : a.max_temp) ?? 30,
      step: r.step || num(own ? a.step : a.target_temp_step) || 0.5,
    };
  }

  _canSet(r) {
    if (r.setpoint) return !!this._state(r.setpoint);
    return !!this._state(r.climate) && !this._off(r) && this._stateWish(r) != null;
  }

  _mode(s) {
    const h = this._hass;
    if (h.formatEntityState) { try { return h.formatEntityState(s); } catch (e) { /* weiter unten */ } }
    return this._t.modes[s.state] || s.state;
  }

  _show(id) {
    const s = this._hass.states[id];
    if (!s) return "–";
    const h = this._hass;
    const u = s.attributes.unit_of_measurement;
    if (h.formatEntityState) {
      /* manche Fassungen geben den Rohwert zurück: dann selbst formatieren */
      try { const f = h.formatEntityState(s); if (f != null && (f !== s.state || !u)) return f; } catch (e) { /* weiter unten */ }
    }
    const n = num(s.state);
    const v = n != null && s.state !== "" && isFinite(s.state) ? n.toLocaleString((h.locale && h.locale.language) || h.language || "en", { maximumFractionDigits: 1 }) : s.state;
    return u ? `${v} ${u}` : v;
  }

  _name(id) {
    const s = this._hass.states[id];
    return (s && s.attributes.friendly_name) || id;
  }

  /* ---------- Bedienen ---------- */

  _moreInfo(id) {
    if (id) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true }));
  }

  _redraw() {
    this._sig = "";
    this._render();
  }

  _stepTarget(r, dir) {
    if (!this._canSet(r)) return;
    const lim = this._limits(r);
    const base = this._wish(r) ?? this._cur(r) ?? 20;
    const value = Math.min(lim.max, Math.max(lim.min, Math.round((base + dir * lim.step) / lim.step) * lim.step));
    const p = this._pending[r.id] || {};
    clearTimeout(p.timer);
    clearTimeout(p.drop);
    p.value = Math.round(value * 100) / 100;
    /* erst senden, wenn das Tippen aufgehört hat */
    p.timer = setTimeout(() => {
      if (r.setpoint) this._hass.callService("input_number" === r.setpoint.split(".")[0] ? "input_number" : "number", "set_value", { entity_id: r.setpoint, value: p.value });
      else this._hass.callService("climate", "set_temperature", { entity_id: r.climate, temperature: p.value });
      p.drop = setTimeout(() => { delete this._pending[r.id]; this._redraw(); }, 15000);
    }, 1200);
    this._pending[r.id] = p;
    this._redraw();
  }

  /* Im Grundriss bleibt die Fläche frei, bis ein Raum angetippt wird */
  get _isPlan() {
    return !!this._model && this._viewOf(this._model) === "plan";
  }

  /* Welche Ansicht gilt: die gewählte, wenn das Haus sie hergibt */
  _viewOf(m) {
    const v = this._view;
    if (v === "plan" && m.hasPlan) return "plan";
    if (v === "area" && m.hasArea) return "area";
    if (v === "tiles") return "tiles";
    return m.hasArea ? "area" : m.hasPlan ? "plan" : "tiles";
  }

  _select(id) {
    this._sel = this._sel === id && (!this._wide || this._isPlan) ? null : id;
    try { localStorage.setItem("raumwaerme-card-room", this._sel || ""); } catch (e) { /* ohne Speicher */ }
    this._redraw();
  }

  /* ---------- Verlauf ---------- */

  _history(r) {
    const hours = this._hours;
    const key = r.id + "|" + hours;
    const c = this._hist[key];
    if (c && (c.loading || Date.now() - c.t < 300000)) return c;
    const ids = [r.climate, r.sensor, r.valve, r.climate ? null : r.setpoint].filter(Boolean);
    if (!ids.length || !this._hass.callWS) return null;
    const end = new Date(), start = new Date(end.getTime() - hours * 3600000);
    const entry = (this._hist[key] = { t: Date.now(), loading: true, data: c && c.data, start: c && c.start, end: c && c.end });
    this._hass.callWS({
      type: "history/history_during_period",
      start_time: start.toISOString(), end_time: end.toISOString(),
      entity_ids: ids, minimal_response: false, no_attributes: false, significant_changes_only: false,
    }).then((res) => {
      Object.assign(entry, { data: res || {}, start: start.getTime(), end: end.getTime(), loading: false });
      this._redraw();
    }).catch(() => {
      Object.assign(entry, { loading: false, error: true });
      this._redraw();
    });
    return entry;
  }

  _series(r, hist) {
    const { data, start, end } = hist;
    const rows = (id) => (id && data[id]) || [];
    const at = (e) => Math.min(end, Math.max(start, (e.lu ?? e.lc ?? 0) * 1000));
    const pts = (id, pick) => rows(id).map((e) => ({ t: at(e), v: pick(e) })).filter((p) => p.v != null);
    const attr = (k) => (e) => num(e.a && e.a[k]);
    const st = (e) => num(e.s);
    const out = {};
    out.cur = r.climate ? pts(r.climate, attr("current_temperature")) : [];
    out.sensor = r.sensor ? pts(r.sensor, st) : [];
    if (!out.cur.length) { out.cur = out.sensor; out.sensor = []; }
    out.target = r.climate ? pts(r.climate, attr("temperature")) : r.setpoint ? pts(r.setpoint, st) : [];
    const flags = r.valve
      ? rows(r.valve).map((e) => ({ t: at(e), on: num(e.s) != null ? num(e.s) > 0 : OPEN_STATES.includes(e.s) }))
      : rows(r.climate).map((e) => ({ t: at(e), on: !!e.a && e.a.hvac_action === "heating" }));
    out.heat = [];
    let sum = 0;
    flags.forEach((f, i) => {
      if (!f.on) return;
      const to = i + 1 < flags.length ? flags[i + 1].t : end;
      if (to > f.t) { out.heat.push([f.t, to]); sum += to - f.t; }
    });
    out.share = flags.length ? (sum / (end - start)) * 100 : null;
    return out;
  }

  _chart(r, hist) {
    const t = this._t;
    if (!hist || (!hist.data && hist.loading)) return `<div class="note">${esc(t.loading)}</div>`;
    if (!hist.data) return `<div class="note">${esc(t.no_history)}</div>`;
    const s = this._series(r, hist);
    const all = [...s.cur, ...s.sensor, ...s.target].map((p) => p.v);
    if (!s.cur.length || !all.length) return `<div class="note">${esc(t.no_history)}</div>`;
    const { start, end } = hist;
    let lo = Math.floor((Math.min(...all) - 0.3) * 2) / 2, hi = Math.ceil((Math.max(...all) + 0.3) * 2) / 2;
    if (hi - lo < 2) { const mid = (hi + lo) / 2; lo = Math.floor((mid - 1) * 2) / 2; hi = lo + 2; }
    const X = (ms) => ((ms - start) / (end - start)) * 1000;
    const Y = (v) => 4 + (1 - (v - lo) / (hi - lo)) * 82;
    const f = (n) => n.toFixed(1);
    const line = (p) => p.map((q, i) => `${i ? "L" : "M"}${f(X(q.t))} ${f(Y(q.v))}`).join("") + (p.length ? `H1000` : "");
    const steps = (p) => p.map((q, i) => (i ? `H${f(X(q.t))}V${f(Y(q.v))}` : `M${f(X(q.t))} ${f(Y(q.v))}`)).join("") + (p.length ? `H1000` : "");
    const gstep = hi - lo > 2.5 ? (hi - lo > 6 ? 2 : 1) : 0.5;
    let grid = "", yl = "";
    for (let v = Math.ceil(lo / gstep) * gstep; v <= hi + 1e-9; v += gstep) {
      grid += `<path d="M0 ${f(Y(v))}H1000" class="g"/>`;
      yl += `<div class="yl" style="top:${f(Y(v))}%">${esc(this._fmt(v, gstep < 1 ? 1 : 0))}°</div>`;
    }
    const lang = (this._hass.locale && this._hass.locale.language) || "en";
    const long = this._hours > 24;
    const tick = new Date(start);
    tick.setMinutes(0, 0, 0);
    if (long) tick.setHours(0); else tick.setHours(Math.floor(tick.getHours() / 6) * 6);
    let xl = "";
    for (let i = 0; i < 40; i++) {
      if (long) tick.setDate(tick.getDate() + (i ? 1 : 0)); else tick.setHours(tick.getHours() + (i ? 6 : 0));
      const ms = tick.getTime();
      if (ms < start) continue;
      if (ms > end) break;
      grid += `<path d="M${f(X(ms))} 4V86" class="g"/>`;
      const text = long ? tick.toLocaleDateString(lang, { weekday: "short" }) : tick.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
      xl += `<span style="left:${f(X(ms) / 10)}%">${esc(text)}</span>`;
    }
    const bands = s.heat.map(([a, b]) => `<rect x="${f(X(a))}" y="91" width="${f(Math.max(1.5, X(b) - X(a)))}" height="8" fill="${HEAT}"/>`).join("");
    const css = `<style>.g{stroke:var(--divider-color);stroke-width:1;fill:none}.l{fill:none;stroke-width:2;stroke-linejoin:round}path,rect{vector-effect:non-scaling-stroke}</style>`;
    const svg = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none">${css}${grid}${bands}`
      + (s.sensor.length ? `<path class="l" d="${line(s.sensor)}" stroke="${COLD}" stroke-width="1.5"/>` : "")
      + (s.target.length ? `<path class="l" d="${steps(s.target)}" stroke="${HEAT}" stroke-dasharray="5 4"/>` : "")
      + `<path class="l" d="${line(s.cur)}" stroke="var(--primary-text-color)"/></svg>`;
    const legend = `<div class="legend"><span><i style="border-color:var(--primary-text-color)"></i>${esc(t.actual)}</span>`
      + (s.target.length ? `<span><i class="dash" style="border-color:${HEAT}"></i>${esc(t.target)}</span>` : "")
      + (s.sensor.length ? `<span><i style="border-color:${COLD}"></i>${esc(t.sensor)}</span>` : "")
      + (s.share != null ? `<span><i class="band"></i>${esc(t.heating)} · ${esc(this._fmt(s.share, 0))} %</span>` : "") + `</div>`;
    return `<div class="chart">${svg}${yl}</div><div class="xaxis">${xl}</div>${legend}`;
  }

  /* ---------- Zeichnen ---------- */

  _signature(m) {
    const h = this._hass;
    const parts = [langOf(h), this._sel, this._hours, this._wide ? 1 : 0, this._view, this._viewOf(m) === "area" ? this._wstep : 0];
    const ids = new Set(this._config.header.map(eid));
    [m.outdoor, m.outdoorTemp].forEach((id) => id && ids.add(id));
    if (this._hh) parts.push("hh", this._hh.t, this._hh.loading ? 1 : 0);
    for (const r of m.rooms) {
      [r.climate, r.setpoint, ...r.sensors, r.humidity, r.valve, r.duty, ...r.extras].forEach((id) => id && ids.add(id));
      const p = this._pending[r.id];
      if (p) parts.push("p" + r.id + p.value);
    }
    for (const id of ids) {
      const s = h.states[id];
      if (!s) continue;
      const a = s.attributes;
      parts.push(id, s.state, a.current_temperature, a.temperature, a.hvac_action, a.current_humidity, a.humidity);
    }
    const sel = m.rooms.find((r) => r.id === this._sel);
    const hist = sel && this._hist[sel.id + "|" + this._hours];
    if (hist) parts.push("h", hist.start, hist.loading ? 1 : 0);
    return parts.join("|");
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card></ha-card>`;
      this._bind(this.shadowRoot.querySelector("ha-card"));
    }
    const m = this._ensureModel();
    if (this._hours == null) {
      let stored = null;
      try { stored = parseInt(localStorage.getItem("raumwaerme-card-hours"), 10); } catch (e) { /* ohne Speicher */ }
      this._hours = RANGES.includes(stored) ? stored : RANGES.includes(+this._config.hours) ? +this._config.hours : 24;
    }
    if (!this._view) {
      let stored = null;
      try { stored = localStorage.getItem("raumwaerme-card-view"); } catch (e) { /* ohne Speicher */ }
      const known = ["tiles", "area", "plan"];
      /* die gemerkte Wahl gilt nur, solange die Vorgabe dieselbe ist wie beim Merken */
      const [kept, given] = String(stored || "").split("|");
      const own = known.includes(kept) && given === (this._config.view || "");
      this._view = own ? kept : known.includes(this._config.view) ? this._config.view : "auto";
    }
    if (this._sel === undefined) {
      let stored = null;
      try { stored = localStorage.getItem("raumwaerme-card-room"); } catch (e) { /* ohne Speicher */ }
      this._sel = !this._isPlan && m.rooms.some((r) => r.id === stored) ? stored : null;
    }
    if (this._wide && !this._isPlan && !m.rooms.some((r) => r.id === this._sel)) this._sel = m.rooms[0] ? m.rooms[0].id : null;
    /* Wert angekommen: die Vormerkung fallen lassen */
    for (const r of m.rooms) {
      const p = this._pending[r.id];
      if (p && p.drop && this._stateWish(r) === p.value) { clearTimeout(p.drop); delete this._pending[r.id]; }
    }
    this._humHistory(m);
    const sig = this._signature(m);
    if (sig === this._sig) return;
    this._sig = sig;
    this.shadowRoot.querySelector("ha-card").innerHTML = this._html(m);
  }

  _html(m) {
    const t = this._t, c = this._config;
    if (!m.rooms.length) return `<div class="empty">${esc(t.empty)}</div>`;
    const heatable = m.rooms.filter((r) => r.climate || r.valve);
    const on = heatable.filter((r) => this._heating(r));
    let worst = null;
    for (const r of m.rooms) {
      const d = this._dev(r);
      if (d != null && d < -c.tolerance && (!worst || d < worst.d)) worst = { d, r };
    }
    const count = on.length ? fill(t.count, { on: on.length, all: heatable.length }) : t.none_heating;
    let head = `<div class="head"><div class="count ${on.length ? "on" : ""}"><ha-icon icon="mdi:heating-coil"></ha-icon>${esc(c.title ? c.title + " · " : "")}${esc(count)}</div>`
      + `<div class="where">${worst ? esc(fill(t.coldest, { name: worst.r.name, k: this._fmt(-worst.d) })) : ""}</div>`;
    /* Raumluft: zu feucht zuerst, dann zu trocken */
    const airs = m.rooms.map((r) => ({ r, a: this._air(r) })).filter((x) => x.a && x.a.level);
    const names = (xs) => xs.slice(0, 3).map((x) => x.r.name).join(", ") + (xs.length > 3 ? ` +${xs.length - 3}` : "");
    const wet = airs.filter((x) => x.a.level !== "dry"), dry = airs.filter((x) => x.a.level === "dry");
    if (wet.length) {
      const cls = wet.some((x) => x.a.level === "mould") ? "mould" : "wet";
      const txt = fill(wet.every((x) => this._ventGood(x.a)) ? t.head_vent : t.head_wet, { names: names(wet) });
      head += `<button class="air ${cls}" data-room="${esc(wet[0].r.id)}"><ha-icon icon="mdi:${cls === "mould" ? "water-alert" : "window-open-variant"}"></ha-icon>${esc(txt)}</button>`;
    }
    if (dry.length) head += `<button class="air dry" data-room="${esc(dry[0].r.id)}"><ha-icon icon="mdi:water-off-outline"></ha-icon>${esc(fill(t.head_dry, { names: names(dry) }))}</button>`;
    for (const e of c.header) {
      const id = eid(e);
      if (!this._hass.states[id]) continue;
      head += `<button class="chip" data-info="${esc(id)}"><span>${esc((e && e.name) || this._name(id))}</span>${esc(this._show(id))}</button>`;
    }
    const view = this._viewOf(m);
    const plan = view === "plan", area = view === "area";
    if (m.hasPlan || m.hasArea) {
      const vb = (v, icon) => `<button class="${view === v ? "sel" : ""}" data-view="${v}" title="${esc(t["view_" + v])}" aria-label="${esc(t["view_" + v])}"><ha-icon icon="mdi:${icon}"></ha-icon></button>`;
      head += `<div class="views">${vb("tiles", "view-grid")}${m.hasArea ? vb("area", "view-quilt") : ""}${m.hasPlan ? vb("plan", "floor-plan") : ""}</div>`;
    }
    head += `</div>`;

    const sel = m.rooms.find((r) => r.id === this._sel);
    const detail = sel ? this._detail(sel) : "";
    let left = plan ? `<div class="plans">` : "";
    for (const g of m.floors) {
      const title = m.floors.length > 1 || g.name ? `<div class="floor">${esc(g.name || t.other_floor)}</div>` : "";
      if (plan) {
        const shaped = g.rooms.filter((r) => r.shape);
        const rest = g.rooms.filter((r) => !r.shape);
        left += `<div class="pf">${title}${shaped.length ? this._plan(shaped, m.outlines.filter((o) => o.floor === g.id)) : ""}`
          + (rest.length ? `<div class="grid">${rest.map((r) => this._tile(r)).join("")}</div>` : "") + `</div>`;
        if (!this._wide && sel && g.rooms.includes(sel)) left += detail;
        continue;
      }
      if (area) {
        left += title + this._rows(g.rooms, m, sel, detail);
        continue;
      }
      left += `${title}<div class="grid">`;
      for (const r of g.rooms) {
        left += this._tile(r);
        if (!this._wide && sel === r) left += detail;
      }
      left += `</div>`;
    }
    if (plan) left += `</div>`;
    return `${head}<div class="body ${this._wide && detail ? "wide" : ""}"><div class="list">${left}</div>${this._wide ? detail : ""}</div>`;
  }

  /* Ansicht nach Größe: Kacheln in der gewählten Reihenfolge, ihre Fläche folgt den Quadratmetern.
     Die Räume füllen Streifen; ein Streifen ist so hoch, wie seine Räume zusammen Fläche brauchen. */
  _rows(rooms, m, sel, detail) {
    const gap = 10, minW = 124, minH = 100;
    const avail = Math.max(240, (this._w || 640) - 32 - (this._wide && detail ? 440 : 0));
    /* gedämpft, damit ein kleines Bad neben dem Wohnzimmer lesbar bleibt */
    const weight = (q) => Math.pow(Math.max(3, q || m.sqmMid), 0.75);
    const least = Math.min(...m.rooms.map((r) => weight(r.sqm)));
    /* Bildpunkte je Gewicht: fürs ganze Haus gleich, damit die Etagen vergleichbar bleiben */
    const scale = Math.max((minW * minH * 1.15) / least, 2000 + 3.6 * avail);
    const strip = (items) => {
      const sum = items.reduce((a, x) => a + x.wt, 0);
      const inner = avail - gap * (items.length - 1);
      const h = Math.max(minH, (sum * scale) / inner);
      let ws = items.map((x) => (x.wt * scale) / h);
      /* zu schmale Kacheln auf die Mindestbreite heben, die Nachbarn geben dafür etwas ab */
      let bent = 0;
      const small = ws.filter((w) => w < minW).length;
      if (small && small < ws.length) {
        const total = ws.reduce((a, w) => a + w, 0);
        const big = ws.filter((w) => w >= minW).reduce((a, w) => a + w, 0);
        const f = (total - small * minW) / big;
        const next = ws.map((w) => (w < minW ? minW : w * f));
        if (Math.min(...next) >= minW - 0.5) {
          bent = ws.reduce((a, w, i) => a + Math.abs(next[i] - w), 0) / total;
          ws = next;
        }
      }
      const rest = inner - ws.reduce((a, w) => a + w, 0);
      /* Kosten: Abstand vom angenehmen Format 3:2, dazu Strafe für zu schmale Kacheln und halb leere Streifen */
      let cost = ws.reduce((a, w) => a + Math.max(w / h / 1.5, (h * 1.5) / w) - 1, 0);
      if (items.length > 1 && Math.min(...ws) < minW - 0.5) cost += 1000;
      cost += bent * 3;
      cost += (Math.max(0, rest) / avail) * 4;
      return { items, h, ws, cost, rest };
    };
    /* beste Aufteilung der Reihe in Streifen, die Reihenfolge bleibt */
    const all = rooms.map((r) => ({ r, wt: weight(r.sqm) }));
    const best = [{ cost: 0, strips: [] }];
    for (let j = 1; j <= all.length; j++) {
      for (let i = Math.max(0, j - 8); i < j; i++) {
        const x = strip(all.slice(i, j));
        const c = best[i].cost + x.cost;
        if (!best[j] || c < best[j].cost) best[j] = { cost: c, strips: [...best[i].strips, x] };
      }
    }
    const strips = best[all.length].strips;
    let html = `<div class="rows">`;
    for (const x of strips) {
      const lg = x.h >= 150 ? " lg" : "";
      html += `<div class="arow${lg}" style="height:${x.h.toFixed(0)}px">`
        + x.items.map((it, i) => this._tile(it.r, `flex:${x.ws[i].toFixed(0)} 1 0`)).join("")
        + (x.rest > 8 ? `<i style="flex:${x.rest.toFixed(0)} 1 0"></i>` : "") + `</div>`;
      if (!this._wide && sel && x.items.some((it) => it.r === sel)) html += detail;
    }
    return html + `</div>`;
  }

  /* Grundriss einer Etage: Räume als Flächen, Wände als Fugen dazwischen */
  _plan(rooms, outlines) {
    const t = this._t;
    const b = boxOf([...rooms, ...outlines].flatMap((x) => x.shape));
    const w = b.x1 - b.x0, h = b.y1 - b.y0;
    const u = Math.max(w, h * 0.8) / 100;
    const pad = u * 0.8;
    const f = (n) => (Math.round(n * 100) / 100).toString();
    const poly = (p) => `<polygon points="${p.map((q) => f(q[0]) + "," + f(q[1])).join(" ")}" stroke-width="${f(u * 1.3)}"/>`;
    /* Schrift so groß, wie der Raum es hergibt */
    const fit = (p) => { const r = boxOf(p); return Math.max(0.6, Math.min(1.25, (r.x1 - r.x0) / (21 * u), (r.y1 - r.y0) / (17 * u))); };
    const text = (cls, x, y, size, s, raw) => `<text class="${cls}" x="${f(x)}" y="${f(y)}" font-size="${f(size)}">${raw || esc(s)}</text>`;
    /* Anteil „Ventil offen“ als schmaler Balken unter der Schrift */
    const bar = (r, cx, y, k) => {
      const d = r.duty && this._state(r.duty) ? num(this._state(r.duty).state) : null;
      if (d == null) return "";
      const bw = 14 * u * k, bh = 0.8 * u * k, x = cx - bw / 2;
      return `<rect class="pb" x="${f(x)}" y="${f(y)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bh / 2)}"/>`
        + `<rect class="pd" x="${f(x)}" y="${f(y)}" width="${f((bw * Math.max(0, Math.min(100, d))) / 100)}" height="${f(bh)}" rx="${f(bh / 2)}"/>`;
    };
    let svg = "", names = "";
    for (const o of outlines) {
      const [cx, cy] = centerOf(o.shape), k = fit(o.shape);
      svg += `<g class="pr out">${poly(o.shape)}</g>`;
      if (o.name) names += `<g class="pr out">${text("pn", cx, cy + u * k, 2.6 * u * Math.min(1, k), o.name)}</g>`;
    }
    const order = rooms.filter((r) => r.id !== this._sel).concat(rooms.filter((r) => r.id === this._sel));
    for (const r of order) {
      const cur = this._cur(r), tar = this._target(r), off = this._off(r), heat = this._heating(r);
      const na = r.climate ? !this._state(r.climate) : cur == null;
      const dc = this._devClass(this._dev(r));
      const [cx, cy] = r.label || centerOf(r.shape), k = fit(r.shape);
      const hum = na ? null : this._hum(r);
      const hs = hum ? `${this._fmt(hum.v, 0)} %` : "";
      const sub = na ? t.unavailable : [off ? t.off : tar == null ? "" : `${t.target} ${this._fmt(tar)}°`, hs].filter(Boolean).join(" · ");
      const air = hum ? this._air(r) : null;
      /* Feuchte in der Farbe ihrer Stufe */
      const raw = air && air.level && sub.endsWith(hs) ? esc(sub.slice(0, sub.length - hs.length)) + `<tspan class="${air.level}">${esc(hs)}</tspan>` : "";
      const cls = ["pr", heat ? "heat" : "", na ? "na" : "", this._sel === r.id ? "sel" : ""].filter(Boolean).join(" ");
      svg += `<g class="${cls}" data-room="${esc(r.id)}"><title>${esc(r.name)}</title>${poly(r.shape)}`
        + text("pn", cx, cy - 3.9 * u * k, 3 * u * k, r.name)
        + text("pt " + dc, cx, cy + 1.7 * u * k, 5.4 * u * k, `${this._fmt(cur)}°`)
        + (sub ? text("ps", cx, cy + 5.4 * u * k, (hs && sub !== hs ? 2.35 : 2.8) * u * k, sub, raw) : "") + bar(r, cx, cy + 7 * u * k, k) + `</g>`;
    }
    return `<svg class="plan" viewBox="${f(b.x0 - pad)} ${f(b.y0 - pad)} ${f(w + 2 * pad)} ${f(h + 2 * pad)}">${svg}${names}</svg>`;
  }

  _tile(r, style) {
    const t = this._t;
    const cur = this._cur(r), tar = this._target(r), off = this._off(r), heat = this._heating(r);
    const na = r.climate ? !this._state(r.climate) : cur == null;
    const d = this._dev(r);
    const dc = this._devClass(d);
    const cls = ["tile", heat ? "heat" : "", dc, na ? "na" : "", off ? "offm" : "", this._sel === r.id ? "sel" : ""].filter(Boolean).join(" ");
    let sub;
    if (na) sub = `<span>${esc(t.unavailable)}</span>`;
    else if (off) sub = `<span>${esc(t.off)}</span>`;
    else if (tar == null) sub = `<span>${esc(t.measured)}</span>`;
    else sub = `<span>${esc(t.target)} ${esc(this._fmt(tar))}°</span>` + (dc ? `<span class="dv ${dc}">${d > 0 ? "+" : "−"}${esc(this._fmt(Math.abs(d)))} K</span>` : "");
    const duty = r.duty && this._state(r.duty) ? num(this._state(r.duty).state) : null;
    const hum = na ? null : this._hum(r);
    const air = hum ? this._air(r) : null, lv = (air && air.level) || "";
    const hicon = lv === "mould" ? "water-alert" : lv === "dry" ? "water-off-outline" : "water-percent";
    const icon = heat ? "mdi:fire" : off ? "mdi:power" : r.climate ? "mdi:thermometer" : "mdi:thermometer-lines";
    return `<div class="${cls}" data-room="${esc(r.id)}" title="${esc(r.name)}"${style ? ` style="${style}"` : ""}>`
      + `<div class="top"><span class="name">${esc(r.name)}</span><ha-icon icon="${icon}"></ha-icon></div>`
      + `<div class="cr"><div class="cur">${esc(this._fmt(cur))}<small>${esc(this._unit)}</small></div>${hum ? `<span class="hum ${lv}"><ha-icon icon="mdi:${hicon}"></ha-icon>${esc(this._fmt(hum.v, 0))} %</span>` : ""}</div>`
      + `<div class="sub">${sub}</div>`
      + (duty != null ? `<div class="dutybar"><i style="width:${Math.max(0, Math.min(100, duty)).toFixed(0)}%"></i></div>` : "")
      + `</div>`;
  }

  _detail(r) {
    const t = this._t;
    const cl = this._hass.states[r.climate];
    const cur = this._cur(r), tar = this._target(r), off = this._off(r), heat = this._heating(r);
    const status = cl && BAD.includes(cl.state) ? t.unavailable : heat ? t.heating : off ? t.off : tar != null ? t.idle : "";
    let h = `<div class="detail"><div class="dhead"><div class="name">${esc(r.name)}</div><div class="sub ${heat ? "heat" : ""}">${esc(status)}</div>`
      + (this._wide && !this._isPlan ? "" : `<button class="icon" data-close="1" aria-label="${esc(t.close)}"><ha-icon icon="mdi:close"></ha-icon></button>`) + `</div>`;
    h += `<div class="big"><div class="cur" data-info="${esc(r.climate || r.sensor)}">${esc(this._fmt(cur))}<small>${esc(this._unit)}</small></div>`;
    const wish = this._wish(r);
    if (wish != null || r.setpoint) {
      const can = this._canSet(r), lim = this._limits(r);
      h += `<div class="set"><button data-step="-1" ${can && (wish == null || wish > lim.min) ? "" : "disabled"} aria-label="${esc(t.colder)}"><ha-icon icon="mdi:minus"></ha-icon></button>`
        + `<div class="tv ${this._pending[r.id] ? "pend" : ""}">${esc(this._fmt(wish))}°<small>${esc(r.setpoint ? t.wish : t.target)}</small></div>`
        + `<button data-step="1" ${can && (wish == null || wish < lim.max) ? "" : "disabled"} aria-label="${esc(t.warmer)}"><ha-icon icon="mdi:plus"></ha-icon></button></div>`;
    }
    h += `</div>`;

    const row = (k, v, id) => `<div class="row ${id ? "" : "plain"}" ${id ? `data-info="${esc(id)}"` : ""}><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`;
    if (r.setpoint && tar != null && wish != null && Math.abs(tar - wish) > 0.05 && !off) h += row(t.target_now, `${this._fmt(tar)}°`, r.climate);
    const more = (r.climate ? r.sensors : r.sensors.slice(1)).filter((id) => this._hass.states[id]);
    for (const id of more) h += row(more.length > 1 ? this._name(id) : t.sensor, this._show(id), id);
    const hum = this._hum(r);
    const air = hum ? this._air(r) : null;
    if (hum && !air) h += row(t.humidity, `${this._fmt(hum.v, 0)} %`, hum.id);
    if (air) {
      const lv = air.level || "ok";
      h += `<div class="row" data-info="${esc(hum.id)}"><div class="k">${esc(t.humidity)}</div><div class="v ${air.level}">${esc(this._fmt(hum.v, 0))} % · ${esc(t["lv_" + lv])}</div></div>`;
      if (air.dew != null) h += row(t.dew, `${this._fmt(isF(this._unit) ? (air.dew * 9) / 5 + 32 : air.dew)}°`);
      if (air.out && air.level) h += row(t.outdoor, (air.out.t != null ? `${this._fmt(isF(this._unit) ? (air.out.t * 9) / 5 + 32 : air.out.t)}° · ` : "") + `${this._fmt(air.out.rh, 0)} %`, air.out.id);
      const say = this._advice(air);
      if (say) h += `<div class="advice ${air.level}"><ha-icon icon="mdi:${air.level === "dry" ? "water-off-outline" : air.level === "mould" ? "water-alert" : "window-open-variant"}"></ha-icon><div>${esc(say)}</div></div>`;
    }
    if (r.valve && this._hass.states[r.valve]) {
      const o = this._open(r.valve);
      h += row(t.valve, o == null ? t.unavailable : o ? t.valve_open : t.valve_closed, r.valve);
    }
    if (r.duty && this._hass.states[r.duty]) h += row(t.duty, this._show(r.duty), r.duty);
    if (cl && !BAD.includes(cl.state)) h += row(t.mode, this._mode(cl), r.climate);

    h += `<div class="ranges">` + RANGES.map((x) => `<button class="chip ${x === this._hours ? "sel" : ""}" data-range="${x}">${esc(t["r" + x])}</button>`).join("") + `</div>`;
    h += this._chart(r, this._history(r));

    const extras = r.extras.filter((id) => this._hass.states[id]);
    if (extras.length) h += `<div class="h">${esc(t.extras)}</div>` + extras.map((id) => row(this._name(id), this._show(id), id)).join("");
    return h + `</div>`;
  }

  _bind(root) {
    let timer = null, held = false;
    const cancel = () => { clearTimeout(timer); timer = null; };
    root.addEventListener("pointerdown", (ev) => {
      const tile = ev.target.closest("[data-room]");
      held = false;
      cancel();
      if (!tile) return;
      const r = this._model.rooms.find((x) => x.id === tile.dataset.room);
      /* halten öffnet den Dialog von Home Assistant */
      timer = setTimeout(() => { held = true; if (r) this._moreInfo(r.climate || r.sensor); }, 550);
    });
    for (const n of ["pointerup", "pointercancel", "pointerleave", "pointermove"]) {
      root.addEventListener(n, (ev) => { if (n !== "pointermove" || Math.abs(ev.movementX) + Math.abs(ev.movementY) > 6) cancel(); });
    }
    root.addEventListener("contextmenu", (ev) => { if (ev.target.closest("[data-room]")) ev.preventDefault(); });
    root.addEventListener("click", (ev) => {
      if (held) { held = false; return; }
      const m = this._model;
      const sel = m && m.rooms.find((r) => r.id === this._sel);
      const el = ev.target.closest("[data-step],[data-range],[data-close],[data-view],[data-info],[data-room]");
      if (!el) return;
      if (el.dataset.step) { if (sel) this._stepTarget(sel, +el.dataset.step); }
      else if (el.dataset.range) {
        this._hours = +el.dataset.range;
        try { localStorage.setItem("raumwaerme-card-hours", String(this._hours)); } catch (e) { /* ohne Speicher */ }
        this._redraw();
      }
      else if (el.dataset.view) {
        this._view = el.dataset.view;
        try { localStorage.setItem("raumwaerme-card-view", this._view + "|" + (this._config.view || "")); } catch (e) { /* ohne Speicher */ }
        this._redraw();
      }
      else if (el.dataset.close) this._select(this._sel);
      else if (el.dataset.info) this._moreInfo(el.dataset.info);
      else if (el.dataset.room) this._select(el.dataset.room);
    });
  }
}

/* ---------- Einstellungsdialog ---------- */

const SCHEMA = [
  { name: "title", selector: { text: {} } },
  { name: "ignore", selector: { entity: { multiple: true, filter: [{ domain: "climate" }] } } },
  { name: "label", selector: { label: { multiple: true } } },
  { name: "areas", selector: { area: { multiple: true } } },
  { name: "header", selector: { entity: { multiple: true } } },
  { name: "tolerance", selector: { number: { min: 0.1, max: 5, step: 0.1, mode: "box" } } },
  { name: "humidity_advice", selector: { boolean: {} } },
  { name: "outdoor", selector: { entity: { filter: [{ domain: "weather" }, { domain: "sensor", device_class: "humidity" }] } } },
  { name: "outdoor_temperature", selector: { entity: { filter: [{ domain: "sensor", device_class: "temperature" }] } } },
  { name: "humidity_low", selector: { number: { min: 10, max: 60, step: 1, mode: "box", unit_of_measurement: "%" } } },
  { name: "humidity_high", selector: { number: { min: 40, max: 90, step: 1, mode: "box", unit_of_measurement: "%" } } },
  { name: "hours", selector: { select: { mode: "dropdown", options: [{ value: "24", label: "24 h" }, { value: "72", label: "3 d" }, { value: "168", label: "7 d" }] } } },
];
const viewSchema = (t) => ({ name: "view", selector: { select: { mode: "dropdown", options: ["auto", "tiles", "area", "plan"].map((v) => ({ value: v, label: t["view_" + v] })) } } });

const ROOM_KEYS = ["name", "sqm", "setpoint", "sensor", "humidity", "valve", "duty", "extras"];
const ROOM_SCHEMA = [
  { name: "name", selector: { text: {} } },
  { name: "sqm", selector: { number: { min: 0, max: 500, step: 0.1, mode: "box", unit_of_measurement: "m²" } } },
  { name: "setpoint", selector: { entity: { filter: [{ domain: ["input_number", "number"] }] } } },
  { name: "sensor", selector: { entity: { multiple: true, reorder: true, filter: [{ domain: "sensor", device_class: "temperature" }] } } },
  { name: "humidity", selector: { entity: { filter: [{ domain: "sensor", device_class: "humidity" }] } } },
  { name: "valve", selector: { entity: { filter: [{ domain: ["switch", "binary_sensor", "valve", "sensor", "number"] }] } } },
  { name: "duty", selector: { entity: { filter: [{ domain: "sensor" }] } } },
  { name: "extras", selector: { entity: { multiple: true, reorder: true } } },
];

const EDITOR_STYLE = `
  .rw-h { font-size: 1rem; font-weight: 500; margin: 24px 0 4px; }
  .rw-hint { color: var(--secondary-text-color); font-size: 0.9em; margin: 0 0 10px; }
  .rw-row { display: flex; align-items: center; gap: 4px; min-height: 40px; border-bottom: 1px solid var(--divider-color); }
  .rw-row.floor { font-weight: 500; }
  .rw-row.room { padding-left: 20px; }
  .rw-row span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rw-row button { border: none; background: none; color: var(--primary-text-color); cursor: pointer; padding: 6px; border-radius: 50%; --mdc-icon-size: 22px; display: inline-flex; }
  .rw-row button:hover { background: var(--secondary-background-color); }
  .rw-row button[disabled] { opacity: 0.25; cursor: default; }
`;

class RaumwaermeCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
    this._render();
  }

  _layout() {
    return buildModel(this._hass, { ...DEFAULTS, ...this._config }).floors;
  }

  _move(kind, id, dir) {
    const groups = this._layout();
    const swap = (arr) => {
      const i = arr.indexOf(id), j = i + dir;
      if (i < 0 || j < 0 || j >= arr.length) return false;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return true;
    };
    if (kind === "floor") {
      const ids = groups.filter((g) => g.id).map((g) => g.id);
      if (swap(ids)) this._emit({ ...this._config, floor_order: ids });
      return;
    }
    const g = groups.find((x) => x.rooms.some((r) => r.id === id));
    if (!g) return;
    const ids = g.rooms.map((r) => r.id);
    if (!swap(ids)) return;
    const order = groups.flatMap((x) => (x === g ? ids : x.rooms.map((r) => r.id)));
    this._emit({ ...this._config, room_order: order });
  }

  _roomsChanged(value) {
    const rooms = { ...(this._config.rooms || {}) };
    for (const id in value) {
      const next = { ...(rooms[id] || {}) };
      for (const k of ROOM_KEYS) {
        const v = (value[id] || {})[k];
        if (v == null || v === "" || (Array.isArray(v) && !v.length) || (k === "sqm" && !(v > 0))) delete next[k];
        else next[k] = v;
      }
      if (Object.keys(next).length) rooms[id] = next;
      else delete rooms[id];
    }
    const config = { ...this._config, rooms };
    if (!Object.keys(rooms).length) delete config.rooms;
    this._emit(config);
  }

  _build(t) {
    this.innerHTML = `<style>${EDITOR_STYLE}</style><ha-form class="main"></ha-form>`
      + `<div class="rw-h">${esc(t.order_head)}</div><div class="rw-hint">${esc(t.order_hint)}</div><div class="order"></div>`
      + `<div class="rw-h">${esc(t.rooms_head)}</div><div class="rw-hint">${esc(t.rooms_hint)}</div><ha-form class="rooms"></ha-form>`;
    this._form = this.querySelector("ha-form.main");
    this._order = this.querySelector(".order");
    this._roomForm = this.querySelector("ha-form.rooms");
    this._form.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      const v = ev.detail.value || {};
      const config = { ...this._config };
      for (const s of [...SCHEMA, { name: "view" }]) {
        let x = v[s.name];
        if (s.name === "hours") x = x ? +x : undefined;
        if (s.name === "view" && x === "auto") x = undefined;
        /* Einträge mit eigenem Namen aus dem YAML behalten */
        if (s.name === "header" && Array.isArray(x)) x = x.map((id) => list(this._config.header).find((o) => typeof o !== "string" && eid(o) === id) || id);
        if (x == null || x === "" || (Array.isArray(x) && !x.length) || x === DEFAULTS[s.name]) delete config[s.name];
        else config[s.name] = x;
      }
      this._emit(config);
    });
    this._roomForm.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      this._roomsChanged(ev.detail.value || {});
    });
    this._order.addEventListener("click", (ev) => {
      const b = ev.target.closest("button[data-move]");
      if (!b || b.disabled) return;
      const [kind, id, dir] = b.dataset.move.split("|");
      this._move(kind, id, +dir);
    });
  }

  _render() {
    if (!this._hass || !this._config) return;
    const t = I18N[langOf(this._hass)];
    if (!this._form) this._build(t);

    this._form.hass = this._hass;
    if (this._formLang !== langOf(this._hass)) {
      this._formLang = langOf(this._hass);
      this._form.schema = [...SCHEMA, viewSchema(t)];
    }
    this._form.computeLabel = (s) => t.labels[s.name] || s.name;
    const cfgSig = JSON.stringify(this._config);
    if (cfgSig !== this._cfgSig) {
      const data = {};
      for (const s of SCHEMA) data[s.name] = this._config[s.name] ?? DEFAULTS[s.name];
      for (const k of ["label", "ignore", "areas", "header"]) data[k] = list(data[k]);
      for (const k of ["outdoor", "outdoor_temperature"]) if (typeof data[k] !== "string" || !data[k]) data[k] = undefined;
      data.header = data.header.map(eid);
      data.hours = String(data.hours);
      data.view = ["tiles", "area", "plan"].includes(this._config.view) ? this._config.view : "auto";
      this._form.data = data;
    }

    const groups = this._layout();
    const sig = JSON.stringify(groups.map((g) => [g.id, g.name, g.rooms.map((r) => [r.id, r.name])]));
    if (sig !== this._layoutSig) {
      this._layoutSig = sig;
      const btn = (kind, id, dir, off) => `<button data-move="${esc(kind)}|${esc(id)}|${dir}" ${off ? "disabled" : ""} aria-label="${esc(dir < 0 ? t.up : t.down)}"><ha-icon icon="mdi:arrow-${dir < 0 ? "up" : "down"}"></ha-icon></button>`;
      const real = groups.filter((g) => g.id);
      let html = "";
      for (const g of groups) {
        const fi = real.indexOf(g);
        html += `<div class="rw-row floor"><span>${esc(g.name || t.other_floor)}</span>${g.id ? btn("floor", g.id, -1, fi === 0) + btn("floor", g.id, 1, fi === real.length - 1) : ""}</div>`;
        g.rooms.forEach((r, i) => {
          html += `<div class="rw-row room"><span>${esc(r.name)}</span>${btn("room", r.id, -1, i === 0)}${btn("room", r.id, 1, i === g.rooms.length - 1)}</div>`;
        });
      }
      this._order.innerHTML = html;
      this._roomForm.schema = groups.flatMap((g) => g.rooms).map((r) => ({ type: "expandable", name: r.id, title: r.name, schema: ROOM_SCHEMA }));
    }
    this._roomForm.hass = this._hass;
    this._roomForm.computeLabel = (s) => t.labels[s.name] || s.title || s.name;
    if (cfgSig !== this._cfgSig || sig !== this._dataSig) {
      this._dataSig = sig;
      const rdata = {};
      for (const r of groups.flatMap((g) => g.rooms)) {
        const e = (this._config.rooms || {})[r.id] || {};
        rdata[r.id] = { name: e.name || "", sqm: num(e.sqm) ?? undefined, setpoint: e.setpoint, sensor: list(e.sensor), humidity: e.humidity, valve: e.valve, duty: e.duty, extras: list(e.extras) };
      }
      this._roomForm.data = rdata;
    }
    this._cfgSig = cfgSig;
  }
}

if (!customElements.get("raumwaerme-card")) customElements.define("raumwaerme-card", RaumwaermeCard);
if (!customElements.get("raumwaerme-card-editor")) customElements.define("raumwaerme-card-editor", RaumwaermeCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "raumwaerme-card")) {
  window.customCards.push({
    type: "raumwaerme-card",
    name: "Raumwaerme Card",
    description: I18N[String(navigator.language || "en").toLowerCase().startsWith("de") ? "de" : "en"].description,
    preview: false,
    documentationURL: "https://github.com/orohde/raumwaerme-card",
  });
}

console.info(`%c RAUMWAERME-CARD %c ${VERSION} `, `background:${HEAT};color:#000;font-weight:700`, "background:#333;color:#fff");
