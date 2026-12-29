# For developers

Land Ledger is one [Bun](https://bun.sh) process: it serves a browser app and a JSON API, and keeps its data in JSON files.

## Run it from source

```bash
git clone https://github.com/fatlard1993/land-ledger.git
cd land-ledger
bun install
bun dev --database /tmp/farm.json --port 7451
```

`--database` keeps your experiments away from a real farm's records. `bun dev` rebuilds the client as files change and reloads the browser. In its terminal, `b` forces a build and `stop` quits. For production, `bun run build` and then `bun start`.

| Flag                 | Default              | What it sets                                            |
| -------------------- | -------------------- | ------------------------------------------------------- |
| `-p`, `--port`       | `7450`               | the port                                                |
| `-d`, `--database`   | `~/.landLedger.json` | the path every data file's name is made from            |
| `--nassApiKey`       | none                 | USDA NASS key, also `NASS_API_KEY`                      |
| `--agAnalyticsKey`   | none                 | Ag-Analytics key, also `AG_ANALYTICS_KEY`               |
| `--parcelServiceUrl` | none                 | county ArcGIS parcel service, also `PARCEL_SERVICE_URL` |

`bun run cert` takes the same `--database`, and writes the certificate beside it.

## The API

`GET /api` on a running app lists every route, and needs no sign-in. Routes take and return JSON.

With sign-in on, make a token in **Admin** under **API Tokens** and send it as `Authorization: Bearer <token>`. A token has the farmhand role: it can't reach revenue, budget items or loans directly.

To turn sign-in on without a browser, change the `admin` account's passkey first, because the one it starts with is `admin`:

```bash
curl -X PATCH localhost:7450/auth/accounts/admin -H 'Content-Type: application/json' -d '{"passkey":"<new passkey>"}'
curl -X PATCH localhost:7450/auth/settings -H 'Content-Type: application/json' -d '{"authEnabled":true}'
```

## Where the data is

Every name is made from the `--database` path. By default:

| File | Holds |
| --- | --- |
| `~/.landLedger-<collection>.json` | fields, leases, loans, buildings, equipment, paths, supplies, parcels, schedules, budget items, animals |
| `~/.landLedger-archive-<year>.json` | that year's events, maintenance, feeding, revenue, incidents, application, health and breeding records, and yield map summaries |
| `~/.landLedger-layer-<id>.json` | one yield map's points |
| `~/.landLedger-settings.json` | settings, accounts, tokens, share links, import templates |
| `~/.landLedger-weather.json`, `-benchmarks.json` | caches |
| `~/.landLedger-cert.pem`, `-key.pem` | the certificate, if there is one |

A write goes to a temporary file that is then renamed over the real one, so a crash leaves the last good file. Writes are gathered for 100 ms, and flushed when the process ends.

## The code

|                                |                                                                                   |
| ------------------------------ | --------------------------------------------------------------------------------- |
| Interface, app server, service | [vanilla-bean-components](https://github.com/fatlard1993/vanilla-bean-components) |
| Requests from the browser      | [hypertether](https://github.com/fatlard1993/hypertether)                         |
| Storage                        | [lowdb](https://github.com/typicode/lowdb)                                        |
| Map                            | [Leaflet](https://leafletjs.com) and [Geoman](https://geoman.io)                  |
| Geometry                       | [Turf](https://turfjs.org)                                                        |
| Charts                         | [Chart.js](https://www.chartjs.org)                                               |

- `client/` has a folder for each page. `client/Map/` is the largest: `Map.js` sets up the map, a `*Layer.js` draws each kind of shape, and `FieldPanel.js` is the panel for all of them.
- `client/offlineQueue.js` holds writes made without a connection, and `client/sw.js` is the service worker.
- `server/router/` has the routes, and `server/database/` the storage.
- `lld/` has the design documents: what was decided, and why.

## The design documents

The rules that are easy to get wrong are written down in [money](https://github.com/fatlard1993/land-ledger/blob/main/lld/money.lld.md), [yields](https://github.com/fatlard1993/land-ledger/blob/main/lld/yields.lld.md), [records](https://github.com/fatlard1993/land-ledger/blob/main/lld/records.lld.md) and [access](https://github.com/fatlard1993/land-ledger/blob/main/lld/access.lld.md): what counts as revenue and cost, what a delete takes with it, who may see what. Each rule has its reason and a check beside it, and [lldtdd](https://fatlard1993.github.io/lldtdd/) runs the checks against the code. To change a rule, change it there too.

## Change it

```bash
bun run build
bun run test
bun run lint
bun run format
```

`bun run test` is the tests and then the design documents; `bun test` and `bun run lld` run one or the other. One test asks for the built page, so build once first. Lint, the tests and the documents run again when you push. If you change how a page looks, retake the pictures in these docs:

```bash
bun run screenshots
bun run screenshots map timeline
```

The first takes them all, the second only those named. It needs Chrome. It runs the app on a throwaway database and port with a made-up farm, from `scripts/screenshotScene.js`, and never opens your own records. The satellite pictures are the public domain NAIP imagery from the USGS National Map, so it needs the internet.

This site is the README and `docs/*.md`, built by `bun run build:site`.
