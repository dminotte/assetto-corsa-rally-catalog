# Assetto Corsa Rally – Catalog

Community data about **Assetto Corsa Rally**: locations, tracks and stages, cars with their classes and groups,
surfaces, weather, race modes, nationalities, service parks, Rally Weekend calendars and race settings, with French and English
labels.

Tools can use it to recognise and name the stages, cars and nationalities they deal with.

> Unofficial and non-commercial. Not affiliated with, endorsed or sponsored by Kunos Simulazioni, Steam or Valve.
> Assetto Corsa Rally and all related names, trademarks and logos belong to their respective owners and are used only to refer to the game.

## The file

Everything lives in one file: [`data.json`](data.json). `gameVersion` is the version of the game the data matches,
and `schemaVersion` changes when the structure of the file does.

| List | Each item |
|---|---|
| `locations` | `id`, `name`, `labels`, `country`, `surfaces` (share of each surface in whole percent) |
| `tracks` | `id`, `location`, `name`, `labels`, `aliases` |
| `stages` | `id`, `track`, `name`, `shortName`, `labels`, `lengthKm`, `aliases` |
| `surfaces` | `id`, `name`, `labels` |
| `cars` | `id`, `manufacturer`, `name`, `labels`, `class`, `group`, `drivetrain` |
| `classes` | `id`, `group`, `name`, `labels` |
| `groups` | `id`, `name`, `labels` |
| `modes` | `id`, `name`, `labels` |
| `weather` | `id`, `name`, `labels`, `aliases` |
| `countries` | `id` (ISO code, `gb-wls` for Wales, `other` for Other), `name`, `labels`, `flag`, `aliases` |
| `challengeGroups` | `id`, `kind` (`sites`, `voitures`, `rallye`), `name`, `shortName`, `labels`, `shortLabels` |
| `challenges` | `id`, `group`, `type` (`time` or `position`), `name`, `labels`, `stage`, `car`, `weather`, `startTime`, `gold`, `silver`, `bronze` |
| `serviceZones` | `id`, `name`, `labels`, `minutes` |
| `rallyCalendars` | `id`, `location`, `name`, `labels`, `days` (each: `weekDay`, `stages`; each stage: `stage`, `serviceZone`, `startTime`) |
| `rallyWeekend` | an object, not a list: `retirePenaltySeconds`, `disqualifyPenaltySeconds` |
| `options` | `id`, `property`, `name`, `labels`, `type` (`choice`, `switch`, `number`, `time`), `values` (each: `value`, `id`, `name`, `labels`, `weather`), `min`, `max`, `step` |

An item refers to another by its id: a stage's `track` is the id of an item of `tracks`.
`labels`, `shortName`, `flag` and `aliases` are only written when needed, and any item may have `aliases`.

The game's challenges (medals) are the two lists `challengeGroups` and `challenges`. They are optional but go together. Their ids are the
game's own (`Saverne_PART1_F`: letters, digits and underscores, case kept), not lowercase names. `name` is the French text of the game and
`labels.en` the English one; `stage`, `car` and `weather` are ids of those lists. A `time` challenge has `gold`, `silver` and `bronze`
in whole, increasing seconds; a `position` challenge (against the AI) has none: gold is 1st, silver 5th or better, bronze 15th or better.

The game's settings are the lists `serviceZones`, `rallyCalendars` and `options`, and the object `rallyWeekend`, each optional (`rallyCalendars` needs
`serviceZones`). Their ids are the game's own, case kept, as for the challenges: `ServiceParkShort`, `SwedenWeekendLong`, `RacePenalty`. As in the rest of the catalog, `name` is the English text of the game and `labels.fr` the French one.

- A service zone is a service park a Rally Weekend can hold; `minutes` is the time it gives to work on the car.
- A Rally Weekend calendar is one the game offers, in one `location`, with its `days` in order. A day has a `weekDay` (`monday`
  to `sunday`) and its `stages` in running order: `stage` is an id of `stages`, in that location; `startTime` is the stage's
  start time, `"HH:MM"`; `serviceZone`, the id of a service zone, is only there when a service park comes before the stage.
  Every day starts with one.
- `rallyWeekend` holds the time penalties of a Rally Weekend's classification. A crew with no time on a stage (retired or
  missing) gets the time of the slowest crew that finished it, without that crew's penalties, plus `retirePenaltySeconds`;
  a disqualified crew gets `disqualifyPenaltySeconds` instead.
- An option is a setting of a race event, as the game's menus show it. `property` is where it sits among the event's settings
  (`AIOptions.Skill`, `WeatherOptions.TargetPreset`). A `choice` lists its `values`: `value` is the number the game stores
  (`RacePenalty`: 0 Off, 1 Light, 2 Realistic), `id` the game's name for it, and a weather value names its item of `weather`.
  A `switch` has the values 0 (off) and 1 (on). A `number` gives `min`, `max` and `step` when the menu has them; a `time` is a
  time of day.

### Ids and aliases

An id is the item's identifier, as written for instance in save files, **in lowercase with only its letters and digits**:
`AlsaceS2MunsterFullReverse` becomes `alsaces2munsterfullreverse`, `Group2/4` becomes `group24`.
To find an item from such an identifier, reduce it the same way (lowercase, accents removed, letters and digits kept)
and look it up among the ids and `aliases`. Casing does not matter: `HyundaiI20NRally2` and `Hyundaii20NRally2` find the same car.

`aliases` lists, in the same form, other spellings of the same item: `wtclear` for the weather `clear` (`WT_CLEAR`),
`alsaces2munster` for the track `munster`, `irleand` for Ireland.
Countries are the exception: their id is their ISO code (`gb-wls` for Wales), and all their spellings are aliases.
`other` is the nationality "Other", which has no flag: `"flag": false`, only written there.

### Names and labels

`name` is the name displayed in the game, or an English name for race modes.
`labels.fr` and `labels.en` are only there when the catalog names the item differently in that language,
and then replace `name` in it: show `labels[language]`, or `name` when there is none.
A stage's `shortName`, for narrow displays, is only there when it differs from `name`.

```json
{
  "id": "livignotesttrack01fullforward",
  "track": "livignotesttrack01",
  "name": "Main Circuit",
  "labels": { "fr": "Circuit de Livigno", "en": "Livigno Circuit" },
  "lengthKm": 0.9
}
```

## Contributing

You found a stage or a car that is missing, or a name that is wrong? Open a pull request.

1. Add or fix the entry in `data.json`. A new item's id is its identifier, reduced as above.
2. Add `labels` where the name displayed in the game is not the one to show, in French or English.
3. Open a pull request describing what you changed and how you checked it (a screenshot is welcome).

The maintainer reviews and merges by hand.

### Rules checked automatically

A GitHub check named **Validate** runs these rules on every pull request, so you see the problem before the maintainer does.
You can run it yourself: `node scripts/validate.mjs`.

- `schemaVersion` is 3 and `gameVersion` is set
- every list is present and not empty
- ids and aliases are lowercase letters and digits (countries: ISO codes, or `other`), and each one names a single item of its list
- every item has a `name`; `labels` only hold `fr` and `en`, each different from `name`
- every reference points to an item that exists: a location's `country` and `surfaces`, a track's `location`,
  a stage's `track`, a class's `group`, a car's `class` and `group` (the group of its class)
- a location's surface shares are whole percentages adding up to 100
- a country's `flag`, when written, is `false`
- every track has a stage, and every stage a positive `lengthKm` when written (leave it out while the length is unknown); a `shortName` differs from `name`
- every car has a `manufacturer` and a `drivetrain`
- each service zone has a positive whole number of `minutes`
- each Rally Weekend calendar has a known `location` and at least one day, each day a `weekDay` and at least one stage, the
  first one after a service park; every stage is in the calendar's location, every `serviceZone` exists, and the start times of
  a day never go back
- each option has a dotted `property` and a known `type`; a `choice` or a `switch` has at least two `values`, each with its own
  whole `value` and `id`, a `switch` exactly 0 and 1, and a value's `weather` exists; only a `number` has `min`, `max` and `step`

## License

[CC BY 4.0](LICENSE). Reuse is welcome with credit to this catalog.

---

## Français

Catalogue communautaire d'**Assetto Corsa Rally** : lieux, parcours et spéciales, voitures avec leurs classes et groupes,
surfaces, météo, modes de course et nationalités, avec des libellés français et anglais.
Données non officielles, sans affiliation avec Kunos Simulazioni, Steam ni Valve.

Un id est l'identifiant de l'élément (tel qu'écrit par exemple dans les sauvegardes), en minuscules, lettres et chiffres seulement
(`alsaces2munsterfullreverse`). `labels.fr` / `labels.en` n'existent que quand le nom à afficher diffère de `name` dans cette langue.

Les défis du jeu (médailles) sont dans `challengeGroups` et `challenges` : identifiants du jeu (`Saverne_PART1_F`, casse conservée), nom français
dans `name` et anglais dans `labels.en`, seuils `gold`, `silver`, `bronze` en secondes pour un défi chronométré (`time`), aucun pour un défi contre l'IA (`position`).

Les réglages du jeu sont dans `serviceZones` (parcs d'assistance, avec leur durée en `minutes`), `rallyCalendars` (calendriers
du Rallye Weekend : un lieu, puis les jours, `weekDay`, et les spéciales dans l'ordre avec `startTime` et, quand un parc
d'assistance la précède, `serviceZone`), `rallyWeekend` (pénalités du classement du Rallye Weekend : un équipage sans temps sur une
spéciale, abandon ou absence, prend le temps du plus lent des arrivés, sans ses pénalités, plus `retirePenaltySeconds` ;
un équipage disqualifié, plus `disqualifyPenaltySeconds`) et `options` (réglages d'une
épreuve tels que les menus les montrent : `property`, `type`, et pour un choix ses `values`, avec le nombre que le jeu enregistre).
Identifiants du jeu, casse conservée, nom anglais dans `name` et français dans `labels.fr`, comme le reste du catalogue.

Pour contribuer : modifie `data.json` et ouvre une pull request. Un contrôle automatique (**Validate**) vérifie les règles
sur chaque pull request. Le mainteneur relit et fusionne à la main.
