# Yield per acre

> client/Charts/chartData.js

**companion:** `lld/farm.js`

The yield chart compares seasons and fields, so everything on it is per acre: a whole field's total beside another field's yield would only show which field is bigger. A harvest can be written down two ways, as a yield per acre or as a total taken off the field, and a field can be harvested several times in a season. These are the rules for getting one honest number out of that.

## A season's harvests of one crop are one yield

Hay is cut several times a season, and what the field made is all of it. So the totals are added up and divided by the acres, rather than one harvest standing for the season.

- cuttings of one crop add up, over the field's acres
  - _Companion.harvests(2026, { outputType: "Hay", quantity: 200 }, { outputType: "Hay", quantity: 150 }) captures cuttings then Subject.yieldDataByField(cuttings, { f: { acreage: 100 } }) captures yields -> yields.f.length === 1 && yields.f[0].yieldPerAcre === 3.5
- another crop off the same ground is a yield of its own, since bushels of wheat and bales of straw don't add
  - _Companion.harvests(2026, { outputType: "Wheat", quantity: 6000 }, { outputType: "Straw", quantity: 900 }) captures both then Subject.yieldDataByField(both, { f: { acreage: 100 } }) captures yields -> yields.f.map(({ crop, yieldPerAcre }) => `${crop} ${yieldPerAcre}`).join() === "Wheat 60,Straw 9"

## Totals are trusted over typed yields

Two loads off one field, each typed at 200 an acre, are still a yield of 200: the same yield written down twice. Two cuttings each typed at 2 tons are 4. The typed numbers alone can't tell these apart, and the totals can, so typed yields are added only when a total is missing.

- two loads with their totals, each typed at 200, are 200 and not 400
  - _Companion.harvests(2026, { quantity: 10000, yieldPerAcre: 200 }, { quantity: 10000, yieldPerAcre: 200 }) captures loads then Subject.yieldDataByField(loads, { f: { acreage: 100 } }) captures yields -> yields.f[0].yieldPerAcre === 200
- without the totals, typed yields are cuttings, and add up
  - _Companion.harvests(2026, { yieldPerAcre: 2 }, { yieldPerAcre: 2 }) captures cuttings then Subject.yieldDataByField(cuttings, { f: { acreage: 100 } }) captures yields -> yields.f[0].yieldPerAcre === 4
- one harvest is the yield typed on it, whatever its total comes to
  - _Companion.harvests(2026, { quantity: 20000, yieldPerAcre: 210 }) captures one then Subject.yieldDataByField(one, { f: { acreage: 100 } }) captures yields -> yields.f[0].yieldPerAcre === 210

## What can't be put per acre is left out

The chart once drew the whole field's harvest under "Yield per acre". A gap says that something wasn't written down; a total drawn as a yield is a wrong number that looks like a very good year.

- a total on a field with no acres is left out, and a yield typed there is still drawn
  - _Companion.harvests(2025, { quantity: 20000 }) captures total then _Companion.harvests(2026, { yieldPerAcre: 210 }) captures typed then Subject.yieldDataByField([...total, ...typed], { f: {} }) captures yields -> yields.f.map(({ year, yieldPerAcre }) => `${year} ${yieldPerAcre}`).join() === "2026 210"
- a field kept in hectares is counted in acres
  - _Companion.harvests(2026, { quantity: 20000 }) captures one then Subject.yieldDataByField(one, { f: { acreage: 40.47, acreageUnit: "ha" } }) captures yields -> yields.f[0].yieldPerAcre === 200

## Money on the charts is per acre too

**module:** `client/Charts/SeasonCharts.js`

Costs are typed by the acre and a harvest's revenue is for the whole field. Set against each other as typed, the net means nothing, so the revenue is divided by the acres before it is drawn, and isn't drawn without them.

- revenue, cost and the net between them are all per acre
  - _Companion.harvests(2025, { yieldPerAcre: 200, revenue: 90000 }) captures sold then _Companion.drawn(Subject.default, { acreage: 100 }, [...sold, { fieldId: "f", category: "input", season: 2025, details: { costPerAcre: 150 } }, { fieldId: "f", category: "input", season: 2026, details: { costPerAcre: 150 } }]) captures drawn -> drawn.Revenue[0] === 900 && drawn["Input cost"][0] === 150 && drawn["Net P/L"][0] === 750
- on a field with no acres the revenue is not drawn
  - _Companion.harvests(2025, { yieldPerAcre: 200, revenue: 90000 }) captures sold then _Companion.drawn(Subject.default, {}, [...sold, { fieldId: "f", category: "input", season: 2025, details: { costPerAcre: 150 } }, { fieldId: "f", category: "input", season: 2026, details: { costPerAcre: 150 } }]) captures drawn -> drawn.Harvest[0] === 200 && drawn.Revenue === undefined
