# Who may see what

> server/router/router.js

**companion:** `lld/farm.js`

There are three roles. An admin runs the accounts. Everyone signed in shares the farm's work. The books, which are recorded income, loans and budgets, are for the financials role.

That last one isn't a wall round every figure, and shouldn't be counted on as one: leases, and the prices typed on events, are open to anyone signed in.

## Sign-in is off until someone turns it on

The app starts open to whoever can reach it. The admin account it starts with has a passkey anyone can read in the docs, so sign-in can't be turned on over it.

- with sign-in off, anyone may read everything, the books included
  - await _Companion.open(Subject.default) captures app then await app.settings.set("authEnabled", false) then await app.reads("nobody", ["/fields", "/revenue", "/export/json"]) captures open -> open === "200,200,200"
- with it on, nobody gets in without signing in
  - await _Companion.open(Subject.default) captures app then await app.reads("nobody", ["/fields", "/events", "/revenue", "/export/json"]) captures shut -> shut === "401,401,401,401"
- it can't be turned on while the admin's passkey is the one it came with
  - await _Companion.open(Subject.default) captures app then await app.settings.set("authEnabled", false) then await app.settings.set("adminPasskeyIsDefault", true) then await app.ask("nobody", "PATCH", "/auth/settings", { authEnabled: true }) captures answer -> answer.status === 400 && app.settings.get("authEnabled") === false

## The books ask for the role at every door

A rule kept on the page alone is no rule. The books were once refused to a farmhand on their own pages and handed over as a spreadsheet, and an import wrote income for anyone signed in. So every way in or out of those three lists asks for the same role.

- a farmhand may not read them, and the financials role and an admin may
  - await _Companion.open(Subject.default) captures app then await app.reads("farmhand", ["/revenue", "/loans", "/budget-items"]) captures farmhand then await app.reads("financials", ["/revenue", "/loans", "/budget-items"]) captures financials then await app.reads("admin", ["/revenue", "/loans", "/budget-items"]) captures admin -> farmhand === "403,403,403" && financials === "200,200,200" && admin === "200,200,200"
- nor export them, by themselves, through a saved template, or in the full backup
  - await _Companion.open(Subject.default) captures app then await app.settings.set("importTemplates", [{ name: "Elevator", collection: "revenue", mapping: {} }]) then Array.of("/export/csv?collection=revenue", "/export/csv?collection=loans", "/export/csv?collection=budgetItems", "/export/csv/template?name=Elevator", "/export/json") captures doors then await app.reads("farmhand", doors) captures farmhand then await app.reads("financials", doors) captures financials -> farmhand === "403,403,403,403,403" && financials === "200,200,200,200,200"
- nor import into them
  - await _Companion.open(Subject.default) captures app then await app.ask("farmhand", "POST", "/import/tabular/apply", { collection: "revenue", rows: [{ Paid: "500" }], mapping: { Paid: "amount" } }) captures farmhand then await app.ask("financials", "POST", "/import/tabular/apply", { collection: "revenue", rows: [{ Paid: "500" }], mapping: { Paid: "amount" } }) captures financials -> farmhand.status === 403 && financials.body.created === 1
- a farmhand reads and exports the rest, leases included
  - await _Companion.open(Subject.default) captures app then await app.settings.set("importTemplates", [{ name: "Lab", collection: "events", mapping: {} }]) then await app.reads("farmhand", ["/events", "/leases", "/export/csv?collection=events", "/export/csv?collection=leases", "/export/csv/template?name=Lab"]) captures farmhand -> farmhand === "200,200,200,200,200"

## A page leaves out what it may not ask for

**module:** `client/Todo/Todo.js`

To Do and Leases show loans among other things, and a page with one list refused shows an error in place of all of them. So a list only the financials role may read isn't asked for by anyone else, and counts as empty. Letting a page draw around any refused list was turned down: anywhere else, a refusal is a fault worth showing.

- a farmhand's To Do page opens with the rest of the work on it, and never asks for the loans
  - await _Companion.show(Subject.default, { "/equipment": [{ name: "Sprayer", status: "needs_service" }] }, { role: "farmhand" }) captures page -> page.text.includes("Sprayer") && !page.asked.includes("/loans")
- whoever may see the loans is still asked for them
  - await _Companion.show(Subject.default, { "/equipment": [{ name: "Sprayer", status: "needs_service" }] }, { role: "financials" }) captures page -> page.asked.includes("/loans")

## The Leases page does the same

**module:** `client/Leases/Leases.js`

- a farmhand's Leases page shows the leases, and never asks for the loans
  - await _Companion.show(Subject.default, { "/leases": [{ role: "tenant", landlordName: "Fence Row", type: "crop_share" }] }, { role: "farmhand" }) captures page -> page.text.includes("Fence Row") && !page.asked.includes("/loans")

## Only an admin runs the accounts

- accounts, tokens, share links and the sign-in setting are refused to the other two roles
  - await _Companion.open(Subject.default) captures app then Array.of("/auth/accounts", "/auth/tokens", "/auth/shares", "/auth/settings") captures doors then await app.reads("farmhand", doors) captures farmhand then await app.reads("financials", doors) captures financials then await app.reads("admin", doors) captures admin -> farmhand === "403,403,403,403" && financials === "403,403,403,403" && admin === "200,200,200,200"
- the settings file alone signs nobody in, since it keeps passkeys, sessions and tokens only as digests
  - await _Companion.open(Subject.default) captures app then await app.create("/auth/accounts", { name: "Hand", passkey: "barn-owl" }) captures hand then await app.signIn(hand) captures session then await app.create("/auth/tokens", { name: "scale" }) captures made then await app.files() then app.file("settings.json") captures file -> file.includes("Hand") && !file.includes("barn-owl") && !file.includes(session.token) && !file.includes(made.token)

## What an admin changes holds at once

A sign-in lasts seven days, and what a session may do is written into it when it starts. So a change to an account goes to its sessions too. Otherwise someone let go would keep the farm's records open for the rest of the week.

- deleting an account signs it out
  - await _Companion.open(Subject.default) captures app then await app.create("/auth/accounts", { name: "Hand", passkey: "barn-owl" }) captures hand then await app.signIn(hand) captures session then await session.reads("/events") captures before then await app.ask("admin", "DELETE", `/auth/accounts/${hand.id}`) then await session.reads("/events") captures after -> before === 200 && after === 401
- a role taken away is gone from a session already open, and one given is there
  - await _Companion.open(Subject.default) captures app then await app.create("/auth/accounts", { name: "Hand", passkey: "barn-owl" }) captures hand then await app.signIn(hand) captures session then await session.reads("/revenue") captures before then await app.ask("admin", "PATCH", `/auth/accounts/${hand.id}`, { roles: { financials: true } }) then await session.reads("/revenue") captures given then await app.ask("admin", "PATCH", `/auth/accounts/${hand.id}`, { roles: { financials: false } }) then await session.reads("/revenue") captures taken -> before === 403 && given === 200 && taken === 403

## A shared link is a report, not a way in

An inspector or a lender wants to see the records, not the app. A link needs no sign-in, so what it opens is one plain page of what it was made for, and only an admin can make one.

- it opens for anyone who has it, showing the lists it names, within its dates, and nothing else
  - await _Companion.open(Subject.default) captures app then await app.create("/application-logs", { date: "2024-05-01", product: "In Range" }) then await app.create("/application-logs", { date: "2022-05-01", product: "Too Old" }) then await app.create("/revenue", { date: "2024-05-01", description: "Private Sale" }) then await app.create("/auth/shares", { name: "Inspector", collections: ["applicationLogs"], dateRange: { start: "2024-01-01", end: "2024-12-31" } }) captures link then await app.ask("nobody", "GET", `/shared/${link.token}`) captures report -> report.body.includes("In Range") && !report.body.includes("Too Old") && !report.body.includes("Private Sale")
- it stops when it is revoked
  - await _Companion.open(Subject.default) captures app then await app.create("/auth/shares", { name: "Inspector", collections: ["events"] }) captures link then await app.ask("nobody", "GET", `/shared/${link.token}`) captures before then await app.ask("admin", "DELETE", `/auth/shares/${link.id}`) then await app.ask("nobody", "GET", `/shared/${link.token}`) captures after -> before.status === 200 && after.status === 404
- a link that expires on a day is good through the end of it
  - await _Companion.open(Subject.default) captures app then new Date().toLocaleDateString("en-CA") captures today then await app.create("/auth/shares", { name: "Today", collections: ["events"], expiresAt: today }) captures good then await app.create("/auth/shares", { name: "Past", collections: ["events"], expiresAt: "2024-01-01" }) captures past then await app.ask("nobody", "GET", `/shared/${good.token}`) captures open then await app.ask("nobody", "GET", `/shared/${past.token}`) captures shut -> open.status === 200 && shut.status === 410

## A link can be copied again, one at a time

A link's token is what opens it, so the list of links leaves the tokens out. Copying one again needs it back, and an admin may ask for that one link. Dropping the copy button was the other way, and it protected nothing: the token is in the settings file as it is, and an admin can always make a new link.

- the list leaves the token out, and asking for the one link gives it
  - await _Companion.open(Subject.default) captures app then await app.create("/auth/shares", { name: "Inspector", collections: ["events"] }) captures link then await app.ask("admin", "GET", "/auth/shares") captures list then await app.ask("admin", "GET", `/auth/shares/${link.id}`) captures one then await app.ask("farmhand", "GET", `/auth/shares/${link.id}`) captures refused -> list.body.length === 1 && !JSON.stringify(list.body).includes(link.token) && one.body.token === link.token && refused.status === 403
