// Checks data.json, so a contributor sees a problem before the maintainer does.
// No dependency: `node scripts/validate.mjs [file]` (default: data.json).
import { readFileSync } from "node:fs";

const file = process.argv[2] || "data.json";
const SCHEMA_VERSION = 3;
// An id or alias is a name of the game in lowercase, letters and digits only (see README).
const NAME_PATTERN = /^[a-z0-9]{1,80}$/;
// A country's id is its ISO code; "other" is the nationality that is none.
const COUNTRY_ID_PATTERN = /^([a-z]{2}(-[a-z0-9]{1,8})?|other)$/;
const LANGUAGES = ["fr", "en"];
const MAX_PROBLEMS = 30;

// The game's challenges (medals): two optional lists that go together. Ids are the game's own (letters, digits, underscores, case kept).
const CHALLENGE_ID_PATTERN = /^[A-Za-z0-9_]{1,80}$/;
const CHALLENGE_KIND_PATTERN = /^[a-z]{3,20}$/;

function checkChallenges(payload, { stages, cars, weather }, add, text) {
  const hasGroups = payload.challengeGroups !== undefined;
  const hasChallenges = payload.challenges !== undefined;
  if (!hasGroups && !hasChallenges) return;
  if (!hasGroups || !hasChallenges) {
    add("challengeGroups and challenges go together.");
    return;
  }
  if (!Array.isArray(payload.challengeGroups) || payload.challengeGroups.length === 0) add("The list challengeGroups is missing or empty.");
  if (!Array.isArray(payload.challenges) || payload.challenges.length === 0) add("The list challenges is missing or empty.");
  const list = (value) => (Array.isArray(value) ? value : []);
  const groups = new Map();
  for (const group of list(payload.challengeGroups)) {
    if (!CHALLENGE_ID_PATTERN.test(String(group?.id))) add(`Challenge group "${group?.id}": invalid id.`);
    else if (groups.has(group.id)) add(`Challenge group ${group.id}: duplicate id.`);
    else groups.set(group.id, group);
    if (!CHALLENGE_KIND_PATTERN.test(String(group?.kind))) add(`Challenge group ${group?.id}: invalid kind.`);
    for (const field of ["name", "shortName"]) if (!text(group?.[field])) add(`Challenge group ${group?.id}: missing ${field}.`);
    for (const field of ["labels", "shortLabels"]) if (!text(group?.[field]?.en)) add(`Challenge group ${group?.id}: missing ${field}.en.`);
  }
  const ids = new Set();
  const used = new Set();
  for (const item of list(payload.challenges)) {
    const label = `Challenge ${item?.id}`;
    if (!CHALLENGE_ID_PATTERN.test(String(item?.id))) add(`Challenge "${item?.id}": invalid id.`);
    else if (ids.has(item.id)) add(`${label}: duplicate id.`);
    else ids.add(item.id);
    if (!groups.has(item?.group)) add(`${label}: unknown group "${item?.group}".`);
    else used.add(item.group);
    if (!text(item?.name)) add(`${label}: missing name.`);
    if (!text(item?.labels?.en)) add(`${label}: missing labels.en.`);
    if (!stages.has(item?.stage)) add(`${label}: unknown stage "${item?.stage}".`);
    if (!cars.has(item?.car)) add(`${label}: unknown car "${item?.car}".`);
    if (!weather.has(item?.weather)) add(`${label}: unknown weather "${item?.weather}".`);
    if (!TIME_PATTERN.test(String(item?.startTime))) add(`${label}: startTime must be "HH:MM".`);
    if (item?.type === "time") {
      const marks = [item.gold, item.silver, item.bronze];
      if (!marks.every((mark) => Number.isInteger(mark) && mark > 0) || !(item.gold <= item.silver && item.silver <= item.bronze)) add(`${label}: gold, silver and bronze must be increasing whole seconds.`);
    } else if (item?.type === "position") {
      if (["gold", "silver", "bronze"].some((field) => item[field] !== undefined)) add(`${label}: a position challenge has no target times.`);
    } else {
      add(`${label}: unknown type "${item?.type}" (time or position).`);
    }
  }
  for (const id of groups.keys()) if (!used.has(id)) add(`Challenge group ${id}: no challenge.`);
}

// Optional lists of the game's settings: the service parks a Rally Weekend can hold, the game's Rally Weekend calendars
// (which need the service parks), and the options of a race event with their values. Their ids are the game's own,
// like the challenges'.
const WEEK_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const OPTION_TYPES = ["choice", "switch", "number", "time"];
const PROPERTY_PATTERN = /^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z][A-Za-z0-9]*)+$/;

function checkSettings(payload, { locations, tracks, stages, weather }, add, text) {
  const named = (item, label) => {
    if (!text(item?.name)) add(`${label}: missing name.`);
    if (item?.labels !== undefined) {
      const entries = item.labels && typeof item.labels === "object" && !Array.isArray(item.labels) ? Object.entries(item.labels) : [];
      if (entries.length === 0) add(`${label}: labels must hold at least one language.`);
      for (const [language, value] of entries) {
        if (!LANGUAGES.includes(language)) add(`${label}: unknown label language "${language}".`);
        else if (!text(value)) add(`${label}: empty ${language} label.`);
        else if (value === item.name) add(`${label}: the ${language} label is the same as name, leave it out.`);
      }
    }
  };
  const list = (key, kind, check) => {
    if (payload[key] === undefined) return;
    if (!Array.isArray(payload[key]) || payload[key].length === 0) {
      add(`The list ${key} is empty or not a list.`);
      return;
    }
    const ids = new Set();
    for (const item of payload[key]) {
      const label = `${kind} ${item?.id}`;
      if (!CHALLENGE_ID_PATTERN.test(String(item?.id))) add(`${kind} "${item?.id}": invalid id.`);
      else if (ids.has(item.id)) add(`${label}: duplicate id.`);
      else ids.add(item.id);
      named(item, label);
      check(item, label);
    }
  };
  list("serviceZones", "Service zone", (zone, label) => {
    if (!Number.isInteger(zone.minutes) || zone.minutes <= 0) add(`${label}: minutes must be a positive whole number.`);
  });
  const zones = new Set((Array.isArray(payload.serviceZones) ? payload.serviceZones : []).map((zone) => zone?.id));
  if (payload.rallyCalendars !== undefined && payload.serviceZones === undefined) add("rallyCalendars needs serviceZones.");
  if (payload.rallyWeekend !== undefined) {
    const rules = payload.rallyWeekend;
    if (!rules || typeof rules !== "object" || Array.isArray(rules)) add("rallyWeekend must be an object.");
    else {
      for (const field of ["retirePenaltySeconds", "disqualifyPenaltySeconds"]) {
        if (!Number.isInteger(rules[field]) || rules[field] < 0) add(`rallyWeekend: ${field} must be a whole number of seconds, 0 or more.`);
      }
      for (const field of Object.keys(rules)) if (!["retirePenaltySeconds", "disqualifyPenaltySeconds"].includes(field)) add(`rallyWeekend: unknown field "${field}".`);
    }
  }
  list("rallyCalendars", "Rally calendar", (calendar, label) => {
    if (!locations.has(calendar.location)) add(`${label}: unknown location "${calendar.location}".`);
    const days = Array.isArray(calendar.days) ? calendar.days : [];
    if (days.length === 0) add(`${label}: days must be a non-empty list.`);
    days.forEach((day, index) => {
      const dayLabel = `${label}, day ${index + 1}`;
      if (!WEEK_DAYS.includes(day?.weekDay)) add(`${dayLabel}: weekDay must be one of ${WEEK_DAYS.join(", ")}.`);
      const runs = Array.isArray(day?.stages) ? day.stages : [];
      if (runs.length === 0) add(`${dayLabel}: stages must be a non-empty list.`);
      else if (runs[0]?.serviceZone === undefined) add(`${dayLabel}: a day starts with a service park.`);
      let previous = "";
      for (const run of runs) {
        const stage = stages.get(run?.stage);
        if (!stage) add(`${dayLabel}: unknown stage "${run?.stage}".`);
        else if (tracks.get(stage.track)?.location !== calendar.location) add(`${dayLabel}: stage ${run.stage} is not in ${calendar.location}.`);
        if (run?.serviceZone !== undefined && !zones.has(run.serviceZone)) add(`${dayLabel}: unknown serviceZone "${run.serviceZone}".`);
        if (!TIME_PATTERN.test(String(run?.startTime))) add(`${dayLabel}: startTime must be "HH:MM".`);
        else if (run.startTime < previous) add(`${dayLabel}: start times must not go back in time.`);
        else previous = run.startTime;
      }
    });
  });
  list("options", "Option", (option, label) => {
    if (!PROPERTY_PATTERN.test(String(option.property))) add(`${label}: property must be a dotted path, like "AIOptions.Skill".`);
    if (!OPTION_TYPES.includes(option.type)) add(`${label}: unknown type "${option.type}" (${OPTION_TYPES.join(", ")}).`);
    const hasValues = option.type === "choice" || option.type === "switch";
    if (!hasValues) {
      if (option.values !== undefined) add(`${label}: only a choice or a switch has values.`);
      for (const field of ["min", "max", "step"]) {
        if (option[field] !== undefined && (option.type !== "number" || typeof option[field] !== "number")) add(`${label}: ${field} is a number, for a number option.`);
      }
      if (typeof option.min === "number" && typeof option.max === "number" && option.min > option.max) add(`${label}: min is above max.`);
      if (typeof option.step === "number" && option.step <= 0) add(`${label}: step must be positive.`);
      return;
    }
    const values = Array.isArray(option.values) ? option.values : [];
    if (values.length < 2) add(`${label}: a ${option.type} has at least two values.`);
    const numbers = new Set();
    const names = new Set();
    for (const value of values) {
      const valueLabel = `${label}, value ${value?.id}`;
      if (!Number.isInteger(value?.value) || value.value < 0) add(`${valueLabel}: value must be a whole number, 0 or more.`);
      else if (numbers.has(value.value)) add(`${valueLabel}: value ${value.value} is already taken.`);
      else numbers.add(value.value);
      if (!CHALLENGE_ID_PATTERN.test(String(value?.id))) add(`${valueLabel}: invalid id.`);
      else if (names.has(value.id)) add(`${valueLabel}: duplicate id.`);
      else names.add(value.id);
      named(value, valueLabel);
      if (value?.weather !== undefined && !weather.has(value.weather)) add(`${valueLabel}: unknown weather "${value.weather}".`);
    }
    if (option.type === "switch" && !(numbers.size === 2 && numbers.has(0) && numbers.has(1))) add(`${label}: a switch has the values 0 and 1.`);
  });
}

export function validateCatalog(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return ["The file must be a JSON object."];
  const problems = [];
  const add = (message) => {
    if (problems.length < MAX_PROBLEMS) problems.push(message);
  };
  const text = (value) => typeof value === "string" && value.trim().length > 0 && value === value.trim();

  if (payload.schemaVersion !== SCHEMA_VERSION) add(`schemaVersion must be ${SCHEMA_VERSION}.`);
  if (!text(payload.gameVersion)) add("gameVersion is missing.");

  // Checks what every item of a list has, and returns the items by id.
  // Ids and aliases are all names of their list: each one names a single item.
  const checkList = (key, kind, idPattern = NAME_PATTERN) => {
    const items = payload[key];
    const byId = new Map();
    if (!Array.isArray(items) || items.length === 0) {
      add(`The list ${key} is missing or empty.`);
      return byId;
    }
    const names = new Map();
    const claim = (name, label) => {
      if (names.has(name)) add(`${label}: "${name}" already names ${names.get(name)}.`);
      else names.set(name, label);
    };
    for (const item of items) {
      const label = `${kind} ${item?.id || "?"}`;
      if (typeof item?.id !== "string" || !idPattern.test(item.id)) {
        add(`${label}: invalid id (lowercase letters and digits only).`);
        continue;
      }
      claim(item.id, label);
      byId.set(item.id, item);
      if (!text(item.name)) add(`${label}: missing name.`);
      if (item.labels !== undefined) {
        const labels = item.labels && typeof item.labels === "object" && !Array.isArray(item.labels) ? item.labels : null;
        if (!labels || Object.keys(labels).length === 0) add(`${label}: labels must hold at least one language.`);
        for (const [language, value] of Object.entries(labels ?? {})) {
          if (!LANGUAGES.includes(language)) add(`${label}: unknown label language "${language}".`);
          else if (!text(value)) add(`${label}: empty ${language} label.`);
          else if (value === item.name) add(`${label}: the ${language} label is the same as name, leave it out.`);
        }
      }
      if (item.aliases !== undefined) {
        if (!Array.isArray(item.aliases) || item.aliases.length === 0) {
          add(`${label}: aliases must be a non-empty list.`);
          continue;
        }
        for (const alias of item.aliases) {
          if (typeof alias !== "string" || !NAME_PATTERN.test(alias)) add(`${label}: invalid alias "${String(alias).slice(0, 40)}" (lowercase letters and digits only).`);
          else claim(alias, label);
        }
      }
    }
    return byId;
  };
  const refers = (item, field, targets, kind) => {
    if (!targets.has(item[field])) add(`${kind} ${item.id}: unknown ${field} "${item[field]}".`);
  };

  const countries = checkList("countries", "Country", COUNTRY_ID_PATTERN);
  for (const country of countries.values()) {
    if (country.flag !== undefined && country.flag !== false) add(`Country ${country.id}: flag is only written as false, for a nationality without a flag.`);
  }
  const surfaces = checkList("surfaces", "Surface");
  const locations = checkList("locations", "Location");
  for (const location of locations.values()) {
    refers(location, "country", countries, "Location");
    const shares = location.surfaces && typeof location.surfaces === "object" && !Array.isArray(location.surfaces) ? Object.entries(location.surfaces) : [];
    if (shares.length === 0) add(`Location ${location.id}: surfaces must give the share of each surface in percent.`);
    for (const [surface, share] of shares) {
      if (!surfaces.has(surface)) add(`Location ${location.id}: unknown surface "${surface}".`);
      if (!Number.isInteger(share) || share <= 0) add(`Location ${location.id}: the share of "${surface}" must be a whole percentage.`);
    }
    const total = shares.reduce((sum, [, share]) => sum + (Number(share) || 0), 0);
    if (shares.length > 0 && total !== 100) add(`Location ${location.id}: surface shares add up to ${total}, not 100.`);
  }

  const tracks = checkList("tracks", "Track");
  for (const track of tracks.values()) refers(track, "location", locations, "Track");
  const stages = checkList("stages", "Stage");
  for (const stage of stages.values()) {
    refers(stage, "track", tracks, "Stage");
    if (stage.shortName !== undefined && (!text(stage.shortName) || stage.shortName === stage.name)) {
      add(`Stage ${stage.id}: shortName must be a short name different from name, or left out.`);
    }
    if (stage.lengthKm !== undefined && !(typeof stage.lengthKm === "number" && stage.lengthKm > 0)) add(`Stage ${stage.id}: lengthKm must be a positive number, or left out.`);
  }
  for (const track of tracks.values()) {
    if (![...stages.values()].some((stage) => stage.track === track.id)) add(`Track ${track.id}: no stage.`);
  }

  const groups = checkList("groups", "Group");
  const classes = checkList("classes", "Class");
  for (const carClass of classes.values()) refers(carClass, "group", groups, "Class");
  const cars = checkList("cars", "Car");
  for (const car of cars.values()) {
    refers(car, "class", classes, "Car");
    refers(car, "group", groups, "Car");
    if (classes.has(car.class) && classes.get(car.class).group !== car.group) add(`Car ${car.id}: its group is not the group of its class.`);
    for (const field of ["manufacturer", "drivetrain"]) if (!text(car[field])) add(`Car ${car.id}: missing ${field}.`);
  }

  checkList("modes", "Mode");
  const weather = checkList("weather", "Weather");
  checkChallenges(payload, { stages, cars, weather }, add, text);
  checkSettings(payload, { locations, tracks, stages, weather }, add, text);
  return problems;
}

// Run as a command (not when imported by a test).
if (process.argv[1] && process.argv[1].endsWith("validate.mjs")) {
  let payload;
  try {
    payload = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`${file}: not valid JSON (${error.message}).`);
    process.exit(1);
  }
  const problems = validateCatalog(payload);
  if (problems.length > 0) {
    console.error(`${file}: ${problems.length} problem(s)${problems.length >= MAX_PROBLEMS ? " (list truncated)" : ""}:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  const count = (key) => `${payload[key].length} ${key}`;
  console.log(`${file}: OK for game ${payload.gameVersion} (${["locations", "tracks", "stages", "cars", "countries"].map(count).join(", ")}).`);
}
