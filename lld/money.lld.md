# Money

> client/Financials/Financials.js

**companion:** `lld/farm.js`

Nobody keeps a second set of books. Costs and prices are typed on the work as it is logged, and Financials adds them up. So each figure has one place it comes from, and the rules here say which records count, in which year, and for how many acres. The figures are for running the farm, not for a tax return.

The farm in these checks has one field, Creek, of 100 acres, and the year is 2024.

## Costs are typed by the acre and counted for the field

A seed bill or a spray is thought of by the acre, so that is how it is asked for. What each kind of event costs by the acre is in one place, `client/utils/eventCosts.js`, which this page, the field's panel and the charts all read. When each had a list of its own, cover crops were missing from two of them.

- a cost by the acre is multiplied by the field's acres
  - await _Companion.books(Subject.default, { events: [{ category: "input", details: { costPerAcre: 150 } }] }) captures books -> books.creek.costs === "$15.0k" && books.text.includes("Inputs$15.0k")
- a cover crop costs its seed and its seeding
  - await _Companion.books(Subject.default, { events: [{ category: "cover_crop", details: { seedCostPerAcre: 20, applicationCostPerAcre: 10 } }] }) captures books -> books.creek.costs === "$3.0k" && books.text.includes("Cover crops$3.0k")
- a soil test's lab fee is for the whole field, so it counts once however many acres there are
  - await _Companion.books(Subject.default, { events: [{ category: "soil_test", details: { labCost: 400 } }] }) captures books -> books.text.includes("Soil testing$400")
- a field kept in hectares costs what its acres do
  - await _Companion.books(Subject.default, { fields: [{ id: "creek", name: "Creek", acreage: 40.47, acreageUnit: "ha" }], events: [{ category: "input", details: { costPerAcre: 150 } }] }) captures books -> books.creek.costs === "$15.0k"

## The field's panel counts the same costs

**module:** `client/Map/FieldEconomics.js`

The panel on the map shows one field's latest season. It is the same work seen from the field, so it has to come to the same figure.

- its costs are for the field's acres, whatever unit they are kept in, with a cover crop among them
  - document.createElement("div") captures panel then Subject.renderEconomics({ acreage: 40.47, acreageUnit: "ha" }, [{ category: "input", season: 2024, date: "2024-05-01", details: { costPerAcre: 10 } }, { category: "cover_crop", season: 2024, date: "2024-09-01", details: { seedCostPerAcre: 20, applicationCostPerAcre: 10 } }], panel) -> panel.textContent.includes("Total Costs$4,000 ($40/ac)")

## Revenue is what was sold, not what was agreed

A harvest's revenue is typed on the harvest, and other income is a record of its own. A lease the farm collects on is an agreement: it says what should be paid, and doesn't know whether it was. So it is no income until the payment is recorded.

- harvest revenue and recorded income are both income
  - await _Companion.books(Subject.default, { events: [{ category: "harvest", details: { revenue: 50000 } }], revenue: [{ date: "2024-03-01", amount: 1200, type: "Barn rental" }] }) captures books -> books.text.includes("Harvest sales$50.0k") && books.text.includes("Barn rental$1.2k")
- a lease the farm collects rent on adds nothing by itself
  - await _Companion.books(Subject.default, { events: [{ category: "harvest", details: { revenue: 50000 } }], leases: [{ role: "lessor", entityType: "field", entityId: "creek", type: "cash_per_acre", rateAmount: 200 }] }) captures books -> books.creek.net === "$50.0k" && !books.text.includes("rent$")

## A crop share is not taken off

The landlord's share of a crop could be worked out from the lease, and isn't. The revenue on a harvest is whatever was typed, and people are told to type only their own part. Taking the share off again would count it twice for everyone who did.

- a field rented for a share of the crop nets all the revenue typed on its harvest
  - await _Companion.books(Subject.default, { events: [{ category: "harvest", details: { revenue: 50000 } }], leases: [{ role: "tenant", entityType: "field", entityId: "creek", type: "crop_share", cropSharePercent: 40, rateAmount: 200 }] }) captures books -> books.creek.revenue === "$50.0k" && books.creek.net === "$50.0k"

## Rent is worked out for a year

**module:** `client/Leases/rent.js`

A lease holds a rate and its dates, never a year's rent, so the rent is worked out when it is shown. Each year of a lease counts in the calendar year it begins. Rent for March to February is one year's rent though it touches two calendar years, and counting every year it touches would charge it twice.

- cash rent by the acre is the rate times the acres, in each year the lease begins a year in and no other
  - Array.from([2023, 2024, 2025, 2026, 2027], year => Subject.rentInYear({ type: "cash_per_acre", rateAmount: 200, startDate: "2024-03-01", endDate: "2027-02-28" }, year, 100)) captures rents -> rents.join() === "0,20000,20000,20000,0"
- rent by the month is for the months the lease ran
  - Subject.rentInYear({ type: "monthly", rateAmount: 100, startDate: "2025-10-15" }, 2025, 100) captures rent -> rent === 300
- for something without acres, a building or a machine, the rate is the rent
  - Subject.rentInYear({ type: "cash_per_acre", rateAmount: 900 }, 2025, 0) captures rent -> rent === 900
- a lease with no dates runs every year
  - Subject.rentInYear({ type: "cash_per_acre", rateAmount: 200 }, 2019, 100) captures rent -> rent === 20000

## Rent paid is a cost of the field it is for

- it comes off the field's net, and is counted among the year's expenses
  - await _Companion.books(Subject.default, { events: [{ category: "harvest", details: { revenue: 50000 } }], leases: [{ role: "tenant", entityType: "field", entityId: "creek", type: "cash_per_acre", rateAmount: 200, startDate: "2024-01-01" }] }) captures books -> books.creek.rent === "$20.0k" && books.creek.net === "$30.0k" && books.creek.perAcre === "$300" && books.text.includes("Cash rent$20.0k")

## Feed costs what the supply behind it costs

A feeding log says how much was fed and to how many head, not what it was worth. The price is the supply's, so it is known only where the schedule names one.

- feed counts at its supply's price for every head fed, and not at all without a supply
  - await _Companion.books(Subject.default, { supplies: [{ id: "hay", costPerUnit: 5 }], "feeding-schedules": [{ id: "herd", supplyId: "hay" }, { id: "strays" }], "feeding-logs": [{ scheduleId: "herd", date: "2024-02-01", amountPerHead: 2, headCount: 30 }, { scheduleId: "strays", date: "2024-02-01", amountPerHead: 2, headCount: 1000 }] }) captures books -> books.text.includes("Feeding$300")

## What is owed or expected is kept apart from what happened

A budget is what is expected, so it is shown by itself and never mixed into what was earned and spent. A loan counts only against net worth; its payments are not an expense here.

- a budgeted expense is shown as expected, and the year still has no transactions
  - await _Companion.books(Subject.default, { "budget-items": [{ type: "expense", name: "Insurance", amount: 100, frequency: "monthly" }] }) captures books -> books.text.includes("Expected expenses: $1,200/yr") && books.text.includes("No transactions recorded for 2024")
- a loan lowers net worth by its balance, and is no expense
  - await _Companion.books(Subject.default, { loans: [{ lender: "Bank", loanAmount: 90000, currentBalance: 60000, monthlyPayment: 1000, assetAppraisalValue: 100000 }] }) captures books -> books.text.includes("Net Worth Snapshot$40,000") && books.text.includes("No transactions recorded for 2024")
- a machine the farm leases is not part of its net worth, whatever it is appraised at
  - await _Companion.books(Subject.default, { equipment: [{ name: "Tractor", tenure: "own", appraisalValue: 30000 }, { name: "Combine", tenure: "lease", appraisalValue: 200000 }] }) captures books -> books.text.includes("Net Worth Snapshot$30,000")
