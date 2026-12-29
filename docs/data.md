# Backing up and moving records

Your records are files in your home folder, on the computer the app runs on. Nobody else has a copy. If the disk dies without a backup, they are gone.

## Back up

Copy every file whose name starts with `.landLedger`. This puts them in a folder with today's date:

```bash
mkdir -p ~/farm-backup-$(date +%F)
cp ~/.landLedger* ~/farm-backup-$(date +%F)/
```

Then put that folder somewhere that isn't this computer: a USB drive in another building, or cloud storage you trust. The files hold your accounts and keys as well as the records, so treat them as private.

The names start with a dot, so file managers hide them until you ask to see hidden files.

## Put a backup back

```bash
cd ~/.land-ledger && bun run service:stop
cp ~/farm-backup-2026-10-20/.landLedger* ~/
bun run service:start
```

Use your own backup's folder in the second line. It replaces what is there now, so if there is any doubt, back that up first. To move to a new computer, install the app there and do the same.

## About "Full backup"

The export button offers a **Full backup**: one file with nearly all your records in it. It is good for keeping, or for giving to another program. **But the app has no way to load it back in**, and it leaves out yield map points, settings and accounts. Copy the files as above for the backup you would restore from.

## Export

The export button is on the Timeline, Fields and Applications pages.

- **Maps**, as GeoJSON: fields, buildings, property lines, paths and equipment.
- **Spreadsheets**, as CSV: events, supplies, equipment, maintenance, revenue, incidents, leases, budget items and application records.

Loans, animals and their health, breeding and feeding records aren't in that list. A developer can get them through the [API](developing.md#the-api).

## Import

The import button on the Timeline takes a CSV or JSON file into events, supplies, revenue or maintenance.

1. Choose what the file holds, and drop it in.
2. Match its columns to the app's. A column you don't match is kept as a property on the record, so nothing is lost.
3. If you will get more files like it, save the matching as a template.

A file can be up to 10 MB and 10,000 rows. Try a few rows first: there is no button to undo an import. Fields and property lines come in [from the map](map.md#or-start-from-a-shape-that-exists), and yield maps [from a field's panel](season.md#yield-maps).
