# Installing

Land Ledger runs on one computer, and you open it in a browser: on that computer, or on any phone or tablet on the same network. Pick a computer that is on when you need the records.

## Set it up

It runs on macOS, Linux, and Windows through [WSL](https://learn.microsoft.com/windows/wsl/install). You need `git`: on a Mac, `xcode-select --install`; on Ubuntu or Debian, `sudo apt install git`. Then paste this in a terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/fatlard1993/land-ledger/main/scripts/install.sh | sh
```

It installs [Bun](https://bun.sh) if you don't have it, puts the app in `~/.land-ledger`, and starts it as a service that comes back when you log in. If your Linux has no systemd user session, it starts the app and prints the line to add so that it starts again.

When it finishes, open `http://localhost:7450`.

## The first ten minutes

1. Find your place. Type a town or an address in the search box at the top of the map.
2. Turn on the satellite pictures with the top button at the right of the map.
3. Draw a field. [The map and your fields](map.md#draw-a-field) shows how.
4. Press the field and add what is planted there.

## Pages the menu leaves out

The menu always has Map, Fields, Financials, To Do and Timeline. The other pages join it only after you have opened them, if there is something in them, and they drop out again when you reload the app. Until then, open them by address and bookmark the ones you use:

| Page         | Address                                |
| ------------ | -------------------------------------- |
| Leases       | `http://localhost:7450/#/leases`       |
| Supplies     | `http://localhost:7450/#/supplies`     |
| Animals      | `http://localhost:7450/#/animals`      |
| Feeding      | `http://localhost:7450/#/feeding`      |
| Applications | `http://localhost:7450/#/applications` |
| Maintenance  | `http://localhost:7450/#/maintenance`  |
| Incidents    | `http://localhost:7450/#/incidents`    |

On another device, put your computer's address in place of `localhost`. Opening **Fields** brings Leases into the menu too.

## Require a sign-in

At first, anyone who can reach the app can read and change everything. To change that, open **Admin**, choose a passkey under **Sign-in is off**, and press **Turn on sign-in**. This device stays signed in. On the others, enter the passkey. A sign-in lasts seven days.

Then give each person an account of their own, with one or more of these roles:

- **Admin**: everything, and the accounts.
- **Financials**: the Financials page, with revenue, budgets and loans.
- **Farmhand**: the daily work.

A farmhand doesn't get the Financials page, but don't count on that to keep money private. Leases, prices on events, and some exports are still open to anyone signed in.

## Open it on another device

Find the computer's address on your network, such as `192.168.1.20`, and open `http://192.168.1.20:7450` on the other device. The computer's own name works too, if your network knows it. For location and offline use on a phone, set up HTTPS as [On your phone, in the field](phone.md#set-up-https) describes.

The app answers only to an IP address or a local name. A public web name pointed at it is refused, which also keeps strange web pages from reaching it. To use it away from home, a private network such as Tailscale or your router's VPN does the job: open the computer's address on that network. Don't put it on the open internet.

## Update

Paste the install command again. It fetches the newest version, rebuilds, and restarts the service. Your records are kept outside the app's folder and aren't touched. [Back them up](data.md#back-up) first anyway.

## Stop, start and look

Run these in the app's folder (`cd ~/.land-ledger`):

| To                        | Run                       |
| ------------------------- | ------------------------- |
| stop it                   | `bun run service:stop`    |
| start it                  | `bun run service:start`   |
| restart it                | `bun run service:reload`  |
| see whether it is running | `bun run service:status`  |
| see what it has printed   | `bun run service:logs`    |
| stop it starting at login | `bun run service:disable` |

To use another port, set it as you install: `curl -fsSL https://raw.githubusercontent.com/fatlard1993/land-ledger/main/scripts/install.sh | LAND_LEDGER_PORT=8080 sh`.

## Optional extras

None of these is needed.

- **County yields.** With a free key from [USDA NASS](https://quickstats.nass.usda.gov/api), the timeline compares your yield with the county average. Enter it in **Admin**.
- **USDA field outlines.** With an Ag-Analytics key, the field outlines on the map come from USDA's Common Land Unit data. Without one they come from OpenStreetMap. Start the app with `--agAnalyticsKey`.
- **County property lines.** If your county runs a public ArcGIS parcel service, give its address with the gear button on the map.

## What leaves your computer

Your records don't. But a map has to come from somewhere, so the app asks other services about places:

- map and satellite pictures of the area you look at: OpenStreetMap, Esri and USDA
- weather for the spot: Open-Meteo
- place searches, and the county a shape is in: OpenStreetMap's Nominatim
- field outlines and property lines, when you ask for them: OpenStreetMap's Overpass, or the services you set up above
- county yields, if you add a key: USDA NASS
