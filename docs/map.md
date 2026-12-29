# The map and your fields

The map is the front door. Everything you draw can be pressed, and pressing it opens a panel with all that is known about it.

![The map with North Circle's panel open: a week's forecast, what is growing, four past years, notes, and costs](map.png)

## Draw a field

1. On the left, leave the top button of the second group pressed: that is the field tool.
2. Press the polygon button below, and click the field's corners one by one. For a square field, use the rectangle button instead.
3. Click the first corner again to finish.
4. Name it, and say whether you own or rent it.

![Drawing a field: corners placed around a round field, with a line to the pointer and a hint to click the first marker to finish](drawing.png)

Corners snap to shapes nearby, so fields that share a fence line meet. Acres are worked out from the shape, and you can switch the unit or type your own figure. The county and state are looked up for you.

To change a shape later, press the field and use **Edit boundary** at the top of its panel. Nothing is kept until you save.

## Or start from a shape that exists

- **Field outlines.** Zoom in to about the size of a county and press the outlines button. Press an outline to take it as your field, then name it.
- **Property lines.** Zoom in close and press the property lines button. Press one, or several that belong together, and save them. How much shows up depends on your county.
- **A file.** Use the folder button for fields from a GeoJSON file, which many farm programs can export. The last button does the same for property lines from a county GIS site. A Shapefile has to be converted to GeoJSON first; [mapshaper.org](https://mapshaper.org) does it.

Imported fields come in as rented. Change that where you own them.

## Draw the rest

The second group on the left picks what you are drawing:

- **Building**: draw its outline. Its panel holds the supplies stored there, income, budget items, leases and incidents.
- **Equipment**: click once where the machine sits. See [Equipment and supplies](equipment.md).
- **Property line**: a border with no fill, for a legal parcel, with its owner and parcel number.
- **Path or road**: click along it, and give it a width and a surface.

**Be careful deleting a property line.** Deleting it from its panel can also delete every field, building, path and machine inside it. The question you are asked first doesn't say so, and there is no undo. [Back up](data.md#back-up) before you try.

## Read the map

| What you see                      | What it means                                               |
| --------------------------------- | ----------------------------------------------------------- |
| Blue outline                      | a field you own                                             |
| Orange outline                    | a field you rent                                            |
| Dashed outline                    | not fenced                                                  |
| Solid outline                     | fenced                                                      |
| Fill color and the little picture | what is there this year: livestock, a crop, or a cover crop |
| Green `$`                         | rent comes in for it                                        |
| Red `$`                           | you pay rent for it                                         |

Zoom out and the names fold into numbers. The satellite button steps through no pictures, Esri's, and USDA's. If one of them doesn't load, try the other.

## A field's panel

From the top: a seven-day forecast, with frost, hard freezes and heavy rain colored; what is there this year; the last five years; your own notes; and what the season cost and earned per acre. Below that come feeding, leases and incidents. After two seasons there are trend charts, and any yield maps you have imported.

**Properties** are yours to make up. Add "soil: silt loam" or "gate code" to a field, a building or a machine, and it stays with it.

If someone else has the same field open, the panel says so. If they change it while you are looking, you are shown the change instead of losing yours.

## The Fields page

The same fields as a list, with total acres, how much is owned and rented, what is growing this year, and leases that need renewing within 90 days. Press one for its history.

![The Fields page: 748.9 acres in six fields, this year's crops, cover and stock, a lease renewal coming up, and a card for each field](fields.png)

Deleting a field takes it off the map. What you recorded on it stays in the timeline.
