# Land Ledger

A farm's records, kept on a map of the farm. Draw your fields, buildings and property lines over satellite pictures, then hang everything else on them: leases, plantings, harvests, spray records, machines, livestock and money. It runs on a computer you own, and there is no subscription.

<p align="center"><a href="https://fatlard1993.github.io/land-ledger/"><img src="docs/read-the-docs.svg" alt="Read the docs at fatlard1993.github.io/land-ledger" width="360"></a></p>

![The map: round fields drawn over satellite pictures, labeled with their crops, and the North Circle field's panel open with a week's forecast, this year's corn, past years and what the season cost](docs/map.png)

## Why

Most of what you need to know about a farm is about a place. What did we put on that field in June? When is the lease on the creek ground up? Which shed is the seed in? A notebook or a spreadsheet makes you remember where you wrote it. Here you press the field, and it is there.

The records stay with you. They are plain files on your own computer. The app does ask a few outside services for map pictures, weather and place names, and [Installing](docs/install.md#what-leaves-your-computer) lists what they are told.

## What it does

### Knows the ground

Fields, buildings, machines, property lines and lanes are drawn on the map, and acres are worked out from the shape. Fields are outlined by whether you own or rent them, and colored by what is on them this year.

More in [The map and your fields](docs/map.md).

### Remembers every season

Plantings, harvests, cover crops, inputs, tillage and soil tests go on one timeline. Give an entry a date still to come and it is a plan. After two seasons, charts show how the soil is changing.

![The Timeline, newest first: planned sorghum and rye at the top, then this fall's corn and soybean harvests with bushels and dollars](docs/timeline.png)

More in [The season](docs/season.md).

### Tells you what is due

The To Do page writes itself from your records: service on the tractor, feed that is overdue, a lease to renew, a cow due to calve.

![The To Do page in three parts: needs attention, coming up and back burner, with hay to feed, a combine to grease, an oil change, a lease renewal and a calf expected](docs/to-do.png)

More in [Equipment and supplies](docs/equipment.md), [Livestock](docs/livestock.md) and [Leases and loans](docs/leases.md).

### Adds up the money

Income and expense by month, where it went, what each field made, and what the farm is worth against what it owes.

![Financials for 2026: net worth, the recurring budget, income and expense by month, and where the money came from and went](docs/financials.png)

More in [Money](docs/money.md).

### Comes along to the field

On a phone, one button logs what you just did, and the phone's location picks the field. With HTTPS set up, it also works out of signal and catches up later.

![Three phone screens: Quick Log with North Circle already picked, a herbicide record being filled in, and the To Do page](docs/phones.png)

More in [On your phone, in the field](docs/phone.md).

## Get it

You need a computer that stays on when you want to use the app: a Mac, a Linux machine, or Windows with [WSL](https://learn.microsoft.com/windows/wsl/install). It also needs `git`. Open a terminal and paste:

```bash
curl -fsSL https://raw.githubusercontent.com/fatlard1993/land-ledger/main/scripts/install.sh | sh
```

Then open `http://localhost:7450` in a browser on that computer. [Installing](docs/install.md) covers the first few minutes, other devices, sign-in and updates.

## Learn more

- [Installing](docs/install.md): setting it up, sign-in, other devices, updates
- [The map and your fields](docs/map.md): drawing, importing and reading the map
- [The season](docs/season.md): the timeline, soil tests, trials, weather and yield maps
- [Leases and loans](docs/leases.md): rent you pay, rent you collect, and mortgages
- [Equipment and supplies](docs/equipment.md): machines, service schedules, what is in the shed
- [Livestock](docs/livestock.md): animals, health, breeding and feeding
- [Money](docs/money.md): income, expense, net worth, and how each number is counted
- [Spray records and sharing](docs/records.md): application records, and reports for someone outside the farm
- [On your phone, in the field](docs/phone.md): Quick Log, HTTPS and working without signal
- [Backing up and moving records](docs/data.md): backups, import and export
- [For developers](docs/developing.md): the API, the code and how to change it

## License

AGPL-3.0 © [justfatlard](https://github.com/fatlard1993)

Use it, run it, modify it. If you distribute or host a modified version, its source stays open too.

The satellite pictures in these docs are USDA Farm Service Agency NAIP imagery, by way of the USGS National Map. The farm drawn on them is made up.
