# MyCars — Vehicle Maintenance Tracker

**Version:** 3.22.2 · **Build:** 20261204-016
**Author:** kraah  
**License:** GNU GPL v3 (with §7 attribution requirement — see `LICENSE`)  
**Live:** https://kraah4.github.io/MyCars/MyCars.html  
**Type:** Offline web application (PWA) — `MyCars.html` + `mycars.js` + `mycars-sw.js`

---

## Overview

MyCars is a privacy-first, offline vehicle maintenance and expense tracker. Everything runs directly in the browser — no server, no account, no data ever leaves your device. Data is stored in browser `localStorage` under the key `mycars_v3`.

The app entry point is `MyCars.html` (markup + styles) with all logic in `mycars.js` and an optional Service Worker (`mycars-sw.js`) for offline cache. It works over `file://` as well as any HTTP server.

---

## What's new in 3.22.2

- **History editing** opens the same type of dialog for service records, fuel entries and charging sessions on desktop and mobile.
- **Imported records** retain custom categories and odometer readings when edited.
- **Showcase data** includes a fictional Tesla Model P with full and partial charging sessions, service history and reminders.
- **PWA updates** refresh the offline app shell for this release.

## What's new in 3.22.1

- **PWA updates** check for a new worker when returning to the app outside an edit form. Icons are cached independently, so an unavailable icon does not prevent updating the app shell.

## What's new in 3.22.0

- **Expense breakdowns** rank categories by amount and show proportional colour bars for an individual vehicle or the selected fleet. Service and administration are tracked separately and both count toward operating costs.
- **Mileage and consumption** add an interactive monthly mileage chart with per-vehicle totals, a year-to-date mileage breakdown, and a fleet consumption breakdown with links to individual trends.
- **Layout and forms** improve narrow-screen layouts for Settings, the Diary, the vehicle wizard, and analytics dialogs. The vehicle wizard can be cancelled on mobile, and the Glass theme uses an opaque edit action bar.
- **Data handling** recognises Czech electricity labels in CSV imports, removes linked work orders when a vehicle is deleted, and keeps displayed fuel entries in sync with storage when a delete fails. PWA updates preserve other applications' caches.
- **PWA metadata** uses a single static manifest and PNG icons over HTTP(S). Opening the app directly from disk skips manifest discovery.

Find the installed version and build in **Settings → About**.

## Quick Start

### Online (GitHub Pages)

Open **https://kraah4.github.io/MyCars/MyCars.html** in any browser.

**iPhone / iPad:** Safari → Share → *Add to Home Screen* — installs as a standalone PWA with offline support and a home screen icon.

**Android / Chrome:** Browser menu → *Install app* or *Add to Home Screen*.

### Local

1. Open `MyCars.html` in any modern browser (Chrome, Firefox, Safari, Edge, Vivaldi)
2. Open **Fleet** (labelled **Cars** on mobile) and select **Add vehicle**
3. Fill in make, model, and fuel type — all other fields are optional
4. Start adding service records (**New record**) and fuel entries (**New fuel entry**). On mobile, use **Add** in the bottom navigation.

> **Note:** Service Worker (offline cache) only activates over HTTP/HTTPS. When opening the file directly via `file://`, the app works fully but without offline caching.

The app supports both **Czech** and **English** — switch via Settings → Interface language.

---

## Pages

| Page | Description |
| --- | --- |
| **Fleet** | Vehicle cards split into **Active vehicles** and a collapsible **Archive** section (sold / decommissioned cars). Cards show document and service status. Asking price and listing link are available in the vehicle details. |
| **Dashboard** | Vehicle status, document expiry alerts, last refuel, key statistics including km driven in the current calendar year, and a **Notes** card with the vehicle's Markdown-formatted notes (shown only when notes exist) |
| **Records** | Service records with 5 summary stat cards, full-text search, category filter |
| **Diary** | Unified chronological timeline of every event across all vehicles — service records, fuel entries, job lifecycle (created / done / cancelled) and vehicle lifecycle (acquired / decommissioned / sold). Grouped by month with sticky headers, full-text search, and multi-select category chips. See the *Diary* section below |
| **Fuel log** | Fuel and charging entries with consumption and average unit price, calculated separately for litres and kWh |
| **Analytics** | Expense charts, per-vehicle consumption trends, and categorized statistics. **Comparison** ranks vehicles by consumption, cost per km, monthly and total costs, and mileage. The detailed table scrolls horizontally. |
| **Reminders** | Km-based and date-based reminders with status indicators; suspended vehicles (storage / in restoration) are folded into their own collapsible section, decommissioned ones are hidden |
| **Service** | Planned-service work orders (jobs) — see the *Service & planned jobs* section below |
| **Data management** | File sync setup, JSON export/import, CSV import, and data deletion (operational or full reset). Dangerous operations are visually separated in a "Danger zone" section |
| **Settings** | Appearance (theme), language, tyre reminders, **reminder notifications** (opt-in Web Notifications), PWA installation, usage statistics, app info |

---

## Vehicle Profile Fields

| Field | Required | Notes |
| --- | --- | --- |
| Make | yes | e.g. Škoda, VW, Audi |
| Model | yes | e.g. Octavia, Golf |
| Year | no | Manufacturing year |
| Plate | no | Displayed in sidebar |
| VIN | no | |
| Fuel type | yes | Petrol / Diesel / LPG / Electric / Hybrid / PHEV |
| Status | yes | One of 6 values — see *Vehicle status* below |
| Classification | no | Standard / Youngtimer / Historic / Veteran — see *Vehicle classification* below |
| Asking price | conditional | Only shown for *For sale* — displayed in the vehicle detail |
| Listing URL | conditional | Only shown for *For sale* — available via **Listing** in the vehicle detail |
| Starting odometer | no | Baseline km for driven distance calculations |
| Acquisition date | no | Date the vehicle was purchased |
| Decommission date | no | Date the vehicle was retired (auto-filled to today when archived if missing) |
| Colour | no | Visual identifier dot in the sidebar |
| Tyres | no | Summer / winter / all-season sets, each with **front and rear axle** parameters: width, aspect ratio, rim diameter, load index, speed index, tyre pressure (low/high load). A “Front = rear” toggle hides the rear fields when both axles share the same specification. Each set also has an optional **manufacture date** field (free text, e.g. `2023` or DOT week/year code `2350`). |
| Documents | no | STK, Emissions, Liability insurance, Comprehensive insurance, Roadside assistance, Motorway vignette — each with expiry date + warning threshold (days) |
| Oil service | no | Interval (km), last done at (km), warning threshold (km remaining) |
| Notes | no | Free text with basic **Markdown** formatting, up to 4 000 characters — edited in its own *Notes* section, rendered on the Dashboard (see *Vehicle notes* below) |

### Vehicle status (6 values)

The status drives where the vehicle appears in the Fleet view (active vs. archive), whether it shows up in the Service / Reminders pages, and whether sale-only fields are exposed.

| Status | Group | Meaning |
| --- | --- | --- |
| **Operational** | active | Daily driver — full participation in Fleet, Reminders, Service |
| **In storage** | active (suspended) | Temporarily off the road — folded under *Suspended* in Reminders |
| **In restoration** | active (suspended) | Being restored — same handling as *In storage* |
| **For sale** | active | Adds the *Asking price* and *Listing URL* fields, shown in the vehicle detail |
| **Sold** | archive | Hidden from active fleet — appears in the collapsible *Archive* section |
| **Decommissioned** | archive | Same archive handling — also used for totalled / scrapped cars |

Legacy backups (`status: "active"` / `status: "inactive"`) are migrated automatically on load and on import: `active → operational`, `inactive → in storage`.

### Vehicle classification (4 values)

A secondary tag that influences a few specific behaviours (e.g. historic cars skip the automatic seasonal tyre reminder and use the 2-year MOT/STK interval).

| Classification | Notes |
| --- | --- |
| **Standard** | Default |
| **Youngtimer** | Informational pill on Fleet / Dashboard |
| **Historic (HV)** | Hint shown in Reminders: *“STK ve 2-letém intervalu, POV není povinné.”* — also skipped by the seasonal tyre reminder |
| **Veteran** | Same MOT exemptions as Historic; usually paired with status *In restoration* or *In storage* |

---

### Vehicle notes (Markdown)

*Added in 3.20.0.* Every vehicle has a free-form notes field that supports a small, safe subset of Markdown.

**Where**

- **Edit vehicle** — dedicated *Notes* section (on mobile a separate accordion item whose collapsed header shows the first line of the note). In the *Add vehicle* wizard the field is part of step 3 (*Service*).
- **Edit / Preview** toggle above the textarea renders the note exactly as it will appear on the Dashboard. A compact syntax hint sits next to the toggle; on narrow screens it moves to its own row and wraps between items (mobile-first).
- **Dashboard** — *Notes* card between *Tyres* and *Recent records*. The card is hidden when the note is empty. Notes are intentionally **not** shown on Fleet cards.

**Supported syntax**

| Markdown | Result |
| --- | --- |
| `# Heading`, `## Heading`, `### Heading` | Three heading levels |
| `**bold**` / `__bold__` | **bold** |
| `*italic*` / `_italic_` | *italic* (`_` only at word boundaries, so `file_name_x` stays intact) |
| `***bold italic***` | ***bold italic*** |
| `~~strike~~` | ~~strike~~ |
| `` `code` `` | inline code |
| `[text](https://…)` | link (opens in a new tab) |
| bare `https://…` URL | auto-link |
| `- item` / `* item` / `+ item` | bullet list (an indented next line continues the item) |
| `1. item` / `1) item` | numbered list |
| `---` / `***` / `___` | horizontal rule |
| blank line / single newline | new paragraph / line break |

Not supported (by design, to keep the parser small): nested lists, tables, block quotes, fenced code blocks, images, raw HTML.

**Implementation & security**

- The parser (`renderMarkdown()` in `mycars.js`, ~70 lines) is self-contained — no external library, which also keeps the app compatible with the strict CSP (`script-src 'self'`, Trusted Types).
- All user text is passed through `esc()` **before** any tag is added, so raw HTML in a note is displayed as text.
- Links are allowed only with `http://`, `https://` or `mailto:` schemes (`javascript:` and others are rendered as plain text) and get `rel="noopener noreferrer"`.
- Data model is unchanged — notes are stored in the existing `car.note` string, so older backups import without migration. Existing plain-text notes render as before; only lines starting with `#`, `-`, `*` or a number followed by `.` become headings or lists.

## Expense Categories

The application uses a fixed set of 6 categories to organise expenses.

| Category | Typical items |
| --- | --- |
| **Vehicle purchase** | Acquisition cost — excluded from cost/km and monthly chart |
| **Administration** | Insurance (liability/comprehensive), MOT/STK, motorway vignette, registration transfer, fees, fines |
| **Fluids & consumables** | Engine oil, washer fluid, coolant, brake fluid, AdBlue |
| **Service & repairs** | All mechanical repairs, filters, brakes, engine parts, timing belt, diagnostics, labour |
| **Tyres & wheels** | Tyre purchase, fitting, balancing, rims, seasonal change, alignment |
| **Equipment & appearance** | Car cosmetics, cleaning, floor mats, accessories, paint repair, interior |

> **Vehicle purchase** is intentionally isolated from all cost-per-km and monthly trend calculations so it does not distort running-cost analysis.

---

## Fuel Types

| Vehicle type | Available fuel types |
| --- | --- |
| Petrol | Natural 95, Natural 95+, Natural 98, Natural 100 |
| Diesel | Diesel, Diesel Premium |
| LPG | LPG |
| Electric | Electric (kWh) |
| Hybrid / PHEV | Natural 95 + Electric |

---

## How Calculations Work

All calculations are centralised in shared helper functions so every page (Dashboard, Fuel log, Analytics) always shows identical numbers.

### Average fuel consumption — full-tank method

Liquid fuel and electricity use separate units and calculation intervals.

1. For each vehicle and unit, sort positive quantities with a valid odometer by odometer, then by date.
2. For each consecutive pair of full refuels or charges, sum quantities after the first entry up to and including the second. Partial fills and charges count within the interval.
3. Divide the quantity by the distance and multiply by 100. Intervals shorter than 5 km and liquid fuel intervals above 40 l/100 km are excluded.
4. The weighted average is the sum of quantities in accepted intervals divided by their total distance, multiplied by 100. In a plug-in hybrid, the distance is the vehicle's whole distance in each interval.

### Consumption trend (Analytics)

In **Analytics → Overview**, select one vehicle and open **Avg. consumption** using the card marked with a coloured lower-right corner. The vehicle dashboard opens the same trend for the current vehicle. The chart opens in a dialog that fills the screen in phone landscape. The consumption scale stays visible while you scroll through dates.

- Each point shows consumption for a dated interval between full refuels or charges. Select a point to see its dates, quantity and distance, or use the previous and next measurement buttons.
- With at least two dated measurements, a dashed line shows the preliminary distance-weighted average. Starting with the fifth measurement, the trend uses the five most recent plotted intervals. A solid line connects the full five-measurement values when at least two are available.
- Liquid fuel (l/100 km) and electricity (kWh/100 km) have separate charts. The vehicle switcher controls which vehicle is plotted.

In an all-vehicle view, **Avg. consumption** opens a breakdown by vehicle. It shows the distance-weighted average, quantity, distance and measurement count for the selected group and for each vehicle, separately for litres and kWh. Open an individual chart directly from this breakdown.

### Expense breakdowns

Under **Analytics → Overview**, open **Operating costs / month** to see how the average is calculated. The detail shows the expense totals, the number of months used and the service, administration and fuel breakdown for each month. The monthly operating cost amounts in **Comparison** open the same detail for the chosen vehicle.

In **Analytics → Overview → Costs**, open **Total spent** to see lifetime expenses by category for the current vehicle or vehicle group. The same card in the vehicle dashboard opens the breakdown for that vehicle. The breakdown includes vehicle purchases, fuel and charging, undated entries and refunds. Categories are sorted by amount from highest to lowest, with coloured bars scaled to the size of each amount. Hover over a statistical card to see what the figure includes.

In **Analytics → Overview → Costs**, open **Administration** to see individual entries from that category for the current vehicle selection. The detail includes entries without a date. Administration expenses count toward operating costs. In the Service section, open **Total service** for the separate list of service expenses.

### Cost per km

```text
costPerKm = (serviceCost + administrationCost + fuelCost) ÷ kmDriven
```

- `serviceCost` excludes **Administration** and **Vehicle purchase**
- `kmDriven = maxOdometer − startingOdometer`
- Vehicle purchase is shown as a separate stat card and never included in running-cost metrics

### Fuel-only cost per km

```text
fuelCostPerKm = totalFuelCost ÷ kmDriven
```

### Average unit price

Total cost divided by total quantity, calculated separately for litres and kWh using entries with both a positive quantity and a recorded price.

### Monthly averages

`monthCount` = number of distinct calendar months containing at least one dated record or fuel entry, including purchase records. Monthly cost averages use dated expenses. The Overview includes the purchase in its overall monthly average. Comparison uses operating costs for its overall monthly average.

```text
avgPerMonth      = totalCost ÷ monthCount         (incl. vehicle purchase)
servicePerMonth  = serviceCost ÷ monthCount
fuelPerMonth     = fuelCost ÷ monthCount
avgKmPerYear     = kmDriven ÷ (monthCount ÷ 12)
```

### Km driven in current calendar year

```text
kmThisYear = maxOdo(current year) − maxOdo(before Jan 1 of current year)
```

- Takes the highest dated odometer reading from January 1 through today.
- Uses the higher of the vehicle’s starting odometer and the highest recorded reading before January 1 as the baseline.
- Comparison applies the same method to the 12 months ending today. The result estimates the distance when the readings do not fall exactly at the boundaries.
- Displayed on the **Dashboard** stat cards and in the **Analytics → Overview → Vehicles** section; for multi-vehicle selections the values are summed

### Monthly chart (Analytics)

- Y-axis scales to the plotted service, administration and fuel amounts. Net refunds in any category extend below zero. Vehicle purchase is excluded.
- Red bars = service expenses · Amber bars = administration expenses · Blue bars = fuel expenses
- Dashed line = monthly operating cost average (service + administration + fuel)
- The chart shows up to 12 months with recorded service, administration or fuel costs, excluding vehicle purchases. The total and average refer to the displayed months.
- Select a month by mouse, touch or keyboard to see its service, administration and fuel breakdown and up to three expense records below the chart.

---

## Reminders

On **Fleet**, **Dashboard**, or **Reminders**, use **Remove** on a motorway vignette alert or swipe the alert left on a touch screen. Confirming clears the saved expiry and warning threshold for that vehicle. Any expense entered separately stays in the vehicle history.

Two reminder types:

**Km-based** (e.g. oil change every 10 000 km)

- Fields: name, interval (km), last done at (km), warn when X km remaining
- When creating a km reminder, the app pre-fills interval and last-done from the vehicle oil service profile

**Date-based** (e.g. MOT expiry)

- Fields: name, date (DD.MM.YYYY) + optional time (HH:MM, 24-hour format)
- When time is set, the *Due soon* / *Overdue* status is calculated to the minute; otherwise it is calculated against noon of the given day

### Automatic (Seasonal)

- The app can automatically remind you to change tyres (Summer/Winter)
- Enabled in **Settings** → **Tyre change reminders**
- Alerts 30 days before **Nov 1** (Winter side) and **Mar 31** (Summer side) for all active vehicles
- Vehicles classified as **Historic** or **Veteran** are skipped (a small hint is shown on the page)

Status: `OK` · `Due soon` (within warning threshold) · `Overdue`

The Reminders page is split into two sections:

- **Active** — operational + for_sale vehicles
- **Suspended** (collapsible, expanded by default) — vehicles in storage or in restoration

Sold / decommissioned vehicles are not listed at all.

### Notifications (opt-in)

The app can show a system notification (Web Notifications API) when a reminder transitions to **Due soon** or **Overdue**.

- **Global toggle** — *Settings → Notifications → Reminder notifications*. First activation triggers the browser permission prompt. If the user has previously blocked notifications, the toggle is disabled and a hint explains how to re-enable them in the browser's site settings. A **Test notification** button appears once permission is granted.
- **Per-reminder toggle** — the reminder modal contains a *Notify me* checkbox (enabled by default). Reminders with notifications turned on are marked with a small 🔔 bell icon next to the delete button on the reminder card (greyed out when global notifications are off).
- **Schedule** — the app checks reminders 2 s after startup, every 15 minutes while open, and whenever the tab becomes visible again. Each reminder fires at most once every 23 hours (`lastNotifiedAt` timestamp) to avoid spam. Vehicles in storage or in restoration are skipped.
- **Clicking a notification** focuses the window and opens the Reminders page.

> **Limit:** The Web Notifications API only fires while MyCars is open in a browser tab or installed as a PWA. True background push (notifications while the tab is closed) would require a Push API server, which is out of scope for an offline PWA.

---

## Service & Planned Jobs

The **Service** page tracks planned-service work orders ("jobs"). Each job represents a visit to a workshop and has:

| Field | Notes |
| --- | --- |
| Vehicle | Picker excludes archived vehicles (sold / decommissioned) for new jobs |
| Workshop | Free text with autocomplete from previously used workshops |
| Start / end date | Date pickers |
| Status | `planned` · `in_progress` · `done` · `cancelled` |
| Estimated cost | Used as the price when the job is converted to a service record |
| Tasks | Checklist — items can be ticked off directly from the fleet card |
| Notes | Free text |

The page groups jobs into four sections: *Currently in service*, *Planned*, *Done* (collapsed) and *Cancelled* (collapsed). Active and upcoming jobs are surfaced on the matching fleet card as a 🔧 or 📅 pill (hover/tap to see the workshop + dates). Marking a job **Done → record** opens a pre-filled record modal (category *Service & repairs*, description = workshop + ticked tasks, price = estimated cost) and flips the job status to `done`.

---

## Diary

The **Diary** page aggregates everything that ever happened to your fleet into a single chronological feed. Four event sources are merged:

| Source | Event types |
| --- | --- |
| `records` | Every service / cost record (coloured by category) |
| `fuels` | Every refuel (litres, price, full-tank flag) |
| `jobs` | Job created · done · cancelled |
| `lifecycle` | Vehicle acquired · decommissioned · sold |

### Scope & filters

- **Vehicle scope** — *(none selected)* shows all active vehicles, the switcher's *All vehicles* option includes the archive, and picking a single car narrows the timeline to that one
- **Search** — full-text over title, subtitle, note, workshop and category
- **Category chips** — clickable, multi-select, coloured per category. Empty selection = everything visible; selecting one or more chips narrows to *records* of those categories only (fuel / jobs / lifecycle hide when any chip is active). An ✕ chip clears the selection. Categories with zero records in the current scope are hidden automatically.
- **Mobile** — chips collapse into a single horizontally scrollable row with a soft fade on the edges; the event counter is hidden (per-month counts are visible in the sticky headers)

### Layout

Events are grouped by month with sticky `Month YYYY` headers. Each item shows a coloured bullet (category colour for records, blue for fuel, purple/green/grey for job transitions, green/orange/red for lifecycle), date, vehicle (colour dot + name + plate), title, optional category badge / subtitle, odometer, cost and note.

> Diary is a **derived view** — there is nothing new in the JSON schema, the page simply rebuilds the timeline from `records`, `fuels`, `jobs` and per-car `acquired` / `decommissioned` fields.

---

## Sample / Showcase Data

A ready-to-import demo dataset lives in [`mycars_showcase_data.json`](mycars_showcase_data.json). It covers all 6 vehicle statuses and all 4 classifications:

- **Operational:** Audi A4 Avant, BMW 530d xDrive, Tesla Model P (fictional battery-electric sample) and Škoda Octavia iV (plug-in hybrid)
- **For sale:** Honda Civic Type R (with asking price + listing URL)
- **In restoration:** Škoda 1000 MB (1967, veterán) — mid-restoration
- **Archive (sold):** Lexus IS 250, Audi Q7, Alfa Giulia, VW Transporter, Škoda 110 R Coupé
- **Archive (decommissioned):** BMW 320i (totalled after rear-end collision)

It also includes six sample **jobs** spanning *planned*, *in_progress* and *done* statuses, plus the matching reminders. Recent sample entries cover partial refuels, charging, a refund and a short-term motorway vignette. The Model P includes 21 full and partial charges, a charging-card refund, service and tyre records, and two reminders.

To try it, open **Data management → Import data (JSON)** and select `mycars_showcase_data.json`.

> ⚠️ Import is destructive — it overwrites your current data. Export a backup first if needed.

---

## Sidebar / Switcher Vehicle Order

Vehicle switcher (top-bar dropdown) and the *Active* section of the Fleet page list vehicles alphabetically (A→Z). Archived vehicles (sold / decommissioned) only appear in the collapsible **Archive** section of the Fleet page and are excluded from the switcher's main list.

---

## Data Backup

### File Sync (automatic cross-device backup)

MyCars supports automatic file-based synchronization via the **File System Access API** (Chrome/Edge only). When enabled, the app writes a `mycars_sync.json` file to a user-chosen folder on every data change. If that folder is synchronized via Nextcloud, Dropbox, Google Drive, or iCloud Drive, data becomes available on all connected computers.

**Setup:**

1. Open **Data management** → Synchronization → **Choose folder…**
2. Pick a folder inside your cloud-synced directory (e.g. `Nextcloud/MyCars/`)
3. Grant read/write permission when prompted (one-time)

**Behaviour:**

- Every data change (new record, edit, deletion) auto-saves `mycars_sync.json` to the chosen folder (throttled to max 1 write per 2 seconds)
- On app startup and when returning to the tab, the app checks if the synced file is newer than local data
- If a newer version is found, a confirmation dialog appears: *"A newer backup was found. Load it?"* — data is never overwritten silently
- The directory handle is persisted in IndexedDB, so the connection survives browser restarts
- If permission is revoked (e.g. browser restart on some systems), the app will request it again on next write

**Limitations:**

- File System Access API is available only in **Chrome and Edge** (desktop). Firefox, Safari, and all mobile browsers do not support it — use manual JSON export/import on those platforms
- Not a real-time sync — changes propagate only when both machines are online and the cloud client has synced the file
- No conflict resolution — if two machines edit data simultaneously before syncing, the newer timestamp wins (after user confirmation)

**Disconnect:** Data management → Synchronization → **Disconnect** removes the folder association. The `mycars_sync.json` file remains in the folder but is no longer updated.

---

### JSON export / import

- **Export:** Data management → Export backup → downloads `mycars_YYYY-MM-DD-HHMMSS.json`. Exports the full state — vehicles, records, fuel entries, reminders, jobs **plus** `settings` (theme, tyre reminders) and `lang`. The file carries `app: "MyCars"`, `version`, and a numeric `schema` field for forward-compatibility detection.
- **Import:** Data management → Import backup → replaces all existing data. The import summary toast shows counts of restored vehicles (incl. archive), records, fuel entries, reminders and jobs. If the backup's `schema` is newer than this build, the app shows a confirmation prompt warning that some fields may be lost — cancel to abort cleanly without touching existing data.

> ⚠️ Import is destructive — it overwrites everything. Always export a backup first.

### Data management options

| Action | Deletes | Keeps |
| --- | --- | --- |
| Delete operational data | Expense records, fuel entries and manual reminders | Vehicles, profiles and work orders |
| Delete everything | All data | — |

---

## CSV Import

Import historical data exported from spreadsheets (e.g. Google Sheets).

> **Overwrite mode:** importing a CSV file **replaces all existing records of that type** for the selected vehicle. The preview screen shows how many existing records will be deleted before you confirm. Always export a JSON backup first if you want to keep the original data.

### Import modal

- **Vehicle** — dropdown `<select>` with vehicles grouped into **Active** and **Archive** optgroups for clear visual separation
- **Import type** — must be explicitly selected (starts with a blank placeholder) to prevent accidental wrong-type imports

### Service records CSV

**Encoding:** UTF-8 · **Delimiter:** comma (`,`)

> **Note:** Column headers must be in Czech (as listed below) — the importer detects columns by their Czech names.

| Column | Required | Format | Notes |
| --- | --- | --- | --- |
| `Datum` *(Date)* | recommended | `DD.MM.YYYY` | Empty date → row imported with warning flag |
| `Stav tachometru` *(Odometer)* | no | number, `\xa0` thousands separator accepted | |
| `Popis` *(Description)* | **yes** | text | Item name / description |
| `Součástky` *(Quantity)* | no | number | Default 1 |
| `Jednotková cena` *(Unit price)* | no | decimal with comma, may contain `Kč` / `\xa0` | |
| `Celková cena` *(Total price)* | **yes** | decimal with comma | |
| `Kategorie` *(Category)* | no | text | Auto-mapped to current categories (see below) |

#### Automatic category mapping

Category names are matched by keyword at import time. The matcher recognises both Czech and English keywords:

| Keywords in category column | Target category |
| --- | --- |
| nákup, vehicle purchase | Vehicle purchase |
| pojištění, insurance, pov, stk, mot, poplatky, fees, přepis, pokuta | Administration |
| olej, oil, chladič, coolant, ostřikovač, washer, brzdová kapalina | Fluids & consumables |
| pneumatik, tyre, tire, kol, wheel, disk, přezutí, vyvážení, geometrie | Tyres & wheels |
| vybavení, equipment, koberec, roletka, autokosmetika, lak, interiér, karoserie | Equipment & appearance |
| *(anything else)* | Service & repairs |

#### Example

```csv
Datum,Stav tachometru,Popis,Součástky,Jednotková cena,Celková cena,Kategorie
5.9.2022,245 448,Oil change Castrol,7,"231,43","1 620,01",oil
5.9.2022,245 448,Oil filter MANN,1,"315,00","315,00",
5.9.2022,245 448,MOT,1,"3 500,00","3 500,00",mot
```

---

### Fuel entries CSV

**Encoding:** UTF-8 · **Delimiter:** comma (`,`)

> **Note:** Column headers must be in Czech (as listed below) — the importer detects columns by their Czech names.

| Column | Required | Format | Notes |
| --- | --- | --- | --- |
| `Datum` *(Date)* | recommended | `DD.MM.YYYY` | |
| `Typ paliva` *(Fuel type)* | no | text | See mapping below |
| `Tankovanó litrů` *(Litres fuelled)* | **yes** | decimal with comma | |
| `Cena za litr` *(Price per litre)* | no | decimal with comma, `Kč`/`\xa0` accepted | |
| `Celková cena` *(Total cost)* | **yes** | decimal with comma | |
| `Stav tachometru` *(Odometer)* | no | number, `\xa0` thousands separator accepted | |
| `Km/tankovaní` *(Km per fill)* | no | ignored | |
| `Prům. spotřeba` *(Avg consumption)* | no | ignored; `Nelze spočítat` (Cannot calculate) accepted | |
| `Plná nádrž` *(Full tank)* | no | `Ano` / `Ne` (Yes / No) | Whether tank was completely filled |
| `Poznámka` *(Note)* | no | text | |

#### Fuel type mapping

| CSV value | Internal type |
| --- | --- |
| `Natural 95`, `E10`, `95` | Natural 95 |
| `Natural 95+`, `95+` | Natural 95+ |
| `Natural 98`, `98` | Natural 98 |
| `Natural 100`, `100` | Natural 100 |
| `Diesel` | Diesel |
| `Diesel Premium` | Diesel Premium |
| `LPG` | LPG |
| `Elektřina`, `Electricity` | Electric |
| *(unknown or empty)* | Natural 95 (default) |

> Use `Plná nádrž: Ano` for a full refuel or charge. Partial refuels and charges contribute to interval quantities. Enter electrical energy in kWh. For electric rows the CSV can use a kWh quantity heading.

#### Example (fuel entries)

```csv
Datum,Typ paliva,Tankováno litrů,Cena za litr,Celková cena,Stav tachometru,Km/tankování,Prům. spotřeba,Plná nádrž,Poznámka
4.7.2022,Natural 95,"42,00","45,00","1 890,00",245 448,—,—,Ano,
8.11.2022,Natural 95,"44,00","47,00","2 068,00",247 127,1 679,"7,8",Ano,
12.12.2022,Natural 95,"10,00","48,50","485,00",247 220,—,—,Ne,Top-up
```

---

## Analytics — All Stat Cards

| Card | Formula | Notes |
| --- | --- | --- |
| Total expenses | service + administration + fuel + vehicle purchase | Open the card to see lifetime totals by category |
| Vehicle purchase | Records in "Vehicle purchase" category | Hidden if zero |
| Administration | Records in "Administration" category | Open the card to see all included entries |
| Cost per km | (service + administration + fuel) ÷ km driven | Excludes purchase |
| Fuel cost per km | fuel cost ÷ km driven | |
| Avg consumption | Full-tank method | l/100 km or kWh/100 km. Select one vehicle to open its trend. |
| Avg / month | total ÷ active months | Incl. purchase |
| Service / month | service ÷ active months | |
| Fuel / month | fuel ÷ active months | |
| Total driven | maxOdometer − startingOdometer | Open the stacked monthly chart and select a month to see the distance by vehicle. Additional mileage from undated readings is shown separately. |
| km this year | Max odo in current year − last odo before Jan 1 | In the vehicle dashboard, open the card for a monthly breakdown and the highest recorded increase. Monthly increases are assigned to the month of the reading. |
| Avg km / year | km driven ÷ (active months ÷ 12) | |

---

## Technical Details

| Property | Value |
| --- | --- |
| **Stack** | Plain HTML + CSS + JavaScript, zero dependencies |
| **Storage** | `localStorage` — key `mycars_v3` |
| **Fonts** | Outfit + JetBrains Mono (Google Fonts CDN) |
| **Protocol** | Works over `file://` and HTTP/HTTPS |
| **Languages** | Czech / English |
| **Themes** | Dark (default), Light and Glass. Glass uses tinted cards over a gradient and solid backgrounds for sticky controls, menus and dialogs. Change theme in Settings. |
| **Mobile** | Bottom navigation with **Add** and **More** on screens ≤ 768 px. Form dialogs become bottom sheets on screens ≤ 600 px. |
| **PWA** | Installable on iOS 16.4+ (Safari → Add to Home Screen) and Android/Chrome |
| **Service Worker** | Cache-first, offline-capable after first load; update detection with in-app toast notification |
| **Codebase** | `MyCars.html` (shell, styles) + `mycars.js` (logic) + `mycars-sw.js` (service worker) |

### localStorage data structure

The `settings` object inside the stored JSON:

```json
"settings": {
  "tireReminders": true,
  "theme": "dark",
  "notificationsEnabled": false
}
```

`theme` accepts `"dark"` (default), `"bright"` (Light mode optimised for direct sunlight), or `"glass"` (frosted glass mode with gradient background).

`notificationsEnabled` is opt-in (default `false`); enabling it requires browser permission for the Web Notifications API.

```json
{
  "cars": [
    {
      "id": "uid",
      "make": "Škoda", "model": "1000 MB", "year": 1967,
      "plate": "VET 1967", "vin": "...", "fuelType": "petrol",
      "status": "in_restoration",
      "classification": "veteran",
      "startOdo": 89450, "color": "#a86b3d",
      "stk": "2027-06-01", "stkWarn": 30,
      "emission": null, "emissionWarn": 30,
      "pov": null, "povWarn": 30,
      "insurance": "2026-05-01", "insuranceWarn": 30,
      "assist": null, "assistWarn": 30,
      "vignette": "2026-01-31", "vignetteWarn": 30,
      "oilInterval": 10000, "oilLastKm": 89450, "oilWarn": 1000,
      "acquired": "2024-04-12", "decommissioned": null,
      "salePrice": null, "saleAdUrl": null,
      "note": ""
    }
  ],
  "records": [
    {
      "id": "uid", "carId": "...", "date": "2025-03-11",
      "odo": 89450, "desc": "Engine rebuild", "cat": "Servis a opravy",
      "qty": 1, "price": 47800, "note": "",
      "createdAt": "...", "updatedAt": "..."
    }
  ],
  "fuels": [
    {
      "id": "uid", "carId": "...", "date": "2025-06-21",
      "odo": 89512, "fuelTypeId": "p98", "liters": 23.4,
      "cost": 1029, "fullTank": true, "note": "",
      "createdAt": "..."
    }
  ],
  "reminders": [
    {
      "id": "uid", "carId": "...", "name": "Oil change",
      "type": "km", "interval": 10000, "lastDone": 89450, "warnAt": 1000,
      "notify": true, "lastNotifiedAt": null
    }
  ],
  "jobs": [
    {
      "id": "uid", "carId": "...", "status": "planned",
      "shop": "Chromování Janáček",
      "startDate": "2026-08-03", "endDate": "2026-08-21",
      "estimatedCost": 22000, "notes": "",
      "tasks": [{ "text": "Demontáž lišt", "done": false }],
      "createdAt": "..."
    }
  ],
  "settings": { "tireReminders": true, "theme": "dark", "notificationsEnabled": false },
  "lang": "cs",
  "savedAt": "2026-06-17T12:00:00.000Z"
}
```

#### Field reference

- `status` — one of `operational` · `storage` · `in_restoration` · `for_sale` · `sold` · `decommissioned`. Legacy `active` / `inactive` values from older backups are migrated on load and on import.
- `classification` — one of `standard` · `youngtimer` · `historic` · `veteran` (defaults to `standard` when missing).
- `salePrice`, `saleAdUrl` — optional; only used when `status === "for_sale"`.
- `jobs[].status` — `planned` · `in_progress` · `done` · `cancelled`.

> **Note:** Expense categories are stored internally in Czech (e.g. `"Provozní náplně"` = Fluids & consumables, `"Servis a opravy"` = Service & repairs). The UI displays translated names based on the selected language.

> Data persists in the browser profile. Clearing browser data or using private/incognito mode will erase it. Use **Settings → Export backup** regularly.

#### Tyre set structure (summer / winter / allseason)

```json
{
  "same": true,
  "front": { "width": 235, "aspect": 45, "rim": 17, "load": 97, "speed": "Y", "plow": 2.2, "phigh": 2.5 },
  "rear": null
}
```

`same: true` → rear axle is identical to front (rear field is null, only front is stored).  
`same: false` → rear object contains its own independent parameters.  
`mfgDate` → optional free-text manufacture date string per set (e.g. `"2023"` or DOT code `"2350"`).  
**Legacy format** (parameters directly on set root, pre-3.10.1) is automatically detected and treated as `same: true`.

---

## PWA — Service Worker & Updates

The Service Worker (`mycars-sw.js`) uses a **cache-first** strategy for the app shell.

- Installation requires `MyCars.html`, `mycars.js` and `manifest.json`. Available app icons are also cached for offline use.
- MyCars checks for updates when the app returns to the foreground outside an edit form. When a new worker takes control, open app pages reload.

To block framing on a host that supports custom response headers, set `Content-Security-Policy: frame-ancestors 'none'` as an HTTP header.

**For developers:** Update `APP_VERSION` and `APP_BUILD` in `mycars.js`, the release metadata in this README and `mycars-sw.js`, and the service worker’s `CACHE_NAME` for every release. The build identifier uses `YYYYMMDD-NNN` (date plus the build sequence for that date).

---

## Regression tests

Run `node tests/regression.test.cjs` for saves, forms, archive and restore,
backup and CSV import, folder sync, and analytics. Run `node tests/service-worker.test.cjs`
for shell caching, offline requests and cache updates. Both suites simulate
browser APIs and require no Node packages.

Run `python tests/responsive.test.py` with PySide6 and Qt WebEngine installed to
check layout from 320 to 1280 CSS pixels, analytics dialogs, and the vehicle,
record, charging, service and reminder forms. The suite loads the app from disk
in a temporary browser profile and uses showcase and synthetic data.
The suite defaults to the offscreen Qt platform for reproducible viewport sizes.
Set `QT_QPA_PLATFORM=wayland` or `QT_QPA_PLATFORM=xcb` to test with a desktop window.

Run `python3 tests/responsive.test.py --falkon` and open the printed loopback
URL in Falkon to run the same checks without PySide6. The test copy uses
showcase data with storage scoped to the local test URL. This mode checks
layout and interactions, including 440×956 and 956×440 CSS pixels for the
iPhone 17 Pro Max layout. Use an actual iPhone for safe-area insets, touch
gestures and the installed PWA. Native file/directory access, notification
permissions and offline PWA startup need checks in supporting browsers.

## License

GNU General Public License v3.0 — see [`LICENSE`](LICENSE).

**Additional term (GPL §7(b)):** All copies and modified versions must preserve the author attribution `Author / Autor: kraah` in the Settings / About section of the application's user interface. Modified versions must additionally be marked as changed per GPL §5(a).
