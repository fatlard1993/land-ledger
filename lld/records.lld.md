# Records

> server/database/store.js

**companion:** `lld/farm.js`

Everything a farm knows is in JSON files in one folder, so a backup is a copy and nothing has to be installed to read it. There are two kinds of record. Some describe what the farm has now: its fields, leases, machines, animals. The others say what happened on a date: harvests, sprays, repairs, income. The first are kept by what they are, the second by when they happened.

## What the farm has is a file for each list

A change to a field writes the fields' file and no other, so one list's writes never wait on another's.

- a new field writes the fields' file, and not the leases'
  - await _Companion.open() captures app then await app.create("/leases", { landlordName: "Fence Row" }) then await app.files() then app.file("leases.json") captures before then await app.create("/fields", { name: "Creek" }) then await app.files() captures files -> app.file("fields.json").includes("Creek") && app.file("leases.json") === before && !app.file("leases.json").includes("Creek")

## What happened is a file for each year

Only the years a change touches are written, so logging today's harvest doesn't rewrite ten years of history.

- a record is in the file of its date's year; moving its date moves it, and deleting it takes it out
  - await _Companion.open() captures app then await app.create("/incidents", { date: "2023-05-02", description: "hail" }) captures hail then await app.files() then app.file("archive-2023.json").includes("hail") captures landed then await app.ask("admin", "PATCH", `/incidents/${hail.id}`, { date: "2024-01-03" }) then await app.files() then app.file("archive-2023.json").includes("hail") captures stayed then app.file("archive-2024.json").includes("hail") captures moved then await app.ask("admin", "DELETE", `/incidents/${hail.id}`) then await app.files() -> landed && moved && !stayed && !app.file("archive-2024.json").includes("hail")
- a season counts before the date, so work done early or late is kept with the season it was for
  - await _Companion.open() captures app then await app.create("/events", { fieldId: "f", date: "2023-12-20", season: 2024, category: "input", name: "early lime" }) then await app.files() captures files -> app.file("archive-2024.json").includes("early lime") && !files.includes("archive-2023.json")

## Deleting takes the record and nothing else

What was done on a field has a worth of its own: it is the farm's yields, its spending, and what an auditor asks for. So it stays when the field goes, still naming it. The same goes for everything else that is named by another record. Nothing is swept up behind a delete, and the prompt before one names only the record that goes.

- a field leaves behind its events, applications, leases, incidents, feeding and animals
  - await _Companion.open() captures app then await app.leftBy("/fields", { "/events": "fieldId", "/application-logs": "fieldId", "/leases": "entityId", "/incidents": "entityId", "/feeding-schedules": "fieldId", "/feeding-logs": "fieldId", "/animals": "fieldId" }) captures left -> left === "/events,/application-logs,/leases,/incidents,/feeding-schedules,/feeding-logs,/animals"
- a machine leaves its service records and schedules, a building its supplies, income and budget, and an animal its health and breeding records
  - await _Companion.open() captures app then await app.leftBy("/equipment", { "/maintenance": "equipmentId", "/maintenance-schedules": "equipmentId", "/loans": "entityId" }) captures machine then await app.leftBy("/buildings", { "/supplies": "buildingId", "/revenue": "entityId", "/budget-items": "entityId" }) captures building then await app.leftBy("/animals", { "/health-records": "animalId", "/breeding-records": "damId" }) captures animal -> machine === "/maintenance,/maintenance-schedules,/loans" && building === "/supplies,/revenue,/budget-items" && animal === "/health-records,/breeding-records"

## A property line is only a line

**module:** `client/Map/Map.js`

Deleting a line from its border once took every field, building, path and machine inside it, unasked. That was written on purpose. The line alone was chosen instead, over taking the rest and asking first, because a legal border isn't the owner of what is drawn inside it.

- deleting a line asks the server to delete the line, and nothing drawn inside it
  - await _Companion.deleteLine(Subject.default) captures map -> map.deleted.join() === "/parcels/line" && map.left.join() === "field,barn,tractor,road"

## A yield map's points go with it

This is the one delete here that takes something along. A yield map can hold 5,000 points, so they are in a file of their own rather than in the year's, where every other write would carry them. Nothing else names that file, and left behind it could never be reached again.

- a yield map's points are kept out of the year's file, and deleting the map deletes them
  - await _Companion.open() captures app then await app.importYieldMap("Lat,Lon,Yield\n40.1,-98.1,187.25") captures layer then await app.files() captures before then app.file("archive-2024.json").includes("40.1") captures inYear then await app.ask("admin", "DELETE", `/precision-layers/${layer.id}`) then await app.files() captures after -> before.includes(`layer-${layer.id}.json`) && !inYear && !after.includes(`layer-${layer.id}.json`)

## Two people editing one record find out

A phone in the field and a computer in the house can both have a record open. Each save says which version it was made from. One made from an older version is refused, with the record as it stands now, so whoever saved second can choose between the two rather than wipe out what they never saw.

- a save made from an older version is refused with the stored record, which keeps the first save
  - await _Companion.open() captures app then await app.create("/fields", { name: "North 40" }) captures field then await app.ask("admin", "PATCH", `/fields/${field.id}`, { name: "North Forty", _v: 1 }) then await app.ask("admin", "PATCH", `/fields/${field.id}`, { name: "Stale", _v: 1 }) captures second then await app.ask("admin", "GET", `/fields/${field.id}`) captures stored -> second.status === 409 && second.body._conflict === true && second.body.current.name === "North Forty" && stored.body.name === "North Forty"
