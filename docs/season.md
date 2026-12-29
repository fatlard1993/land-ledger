# The season

**Timeline** is the farm's diary: everything done on every field, newest first. Pick one field at the top and it reads from the beginning, season by season.

![The Timeline for all fields: planned sorghum and rye, then harvests, cover crops, scouting notes and sprays](timeline.png)

## Log something

Press **+** on the Timeline, or **Event** in a field's panel. Choose what kind it is:

- **Crop**: what you planted, and the seed cost per acre
- **Harvest**: yield, how much was sold, and for how much
- **Cover crop**: one species or a mix, with the rate of each
- **Input**: fertilizer, spray and the like, with the rate and cost per acre
- **Tillage**
- **Soil test**: organic matter, pH, nutrients, soil respiration
- **Stock**: a herd moved onto the field, with a head count
- **Observation**: anything you want to remember

If you enter costs and prices here, [Money](money.md) adds itself up.

**Give it a date still to come and it is a plan.** Plans show with a `~`, and come up on the To Do page as the day gets near.

For sprays that need a full record, with the label's numbers and who applied it, use an [application record](records.md).

## See how the ground is doing

Press **Insights** at the top of the Timeline. With two or more seasons of soil tests, you get a line for each field. Below the charts, a grid shows what each field grew over five seasons.

![Insights: organic matter and soil respiration rising over five seasons, a line for each of three fields](insights.png)

One caution: the chart named "Yield per acre over time" currently draws the whole field's harvest, not the yield per acre. Use it to compare a field with itself. The per-acre figures are in the timeline's harvest entries.

## Run a trial

Edit two or more fields and give them the same **Trial Group**. Mark each one **Treatment** or **Control**. Insights then sets their soil results side by side.

## Weather and the county

Pick a single field and each season's heading shows the weather it had. With a [NASS key](install.md#optional-extras), it also shows how your harvest compares with the county's average for that crop.

When frost, a hard freeze, heavy rain or high wind is forecast in the next five days, a card says so when you open the app. The forecast is for the middle of the farm.

## Yield maps

The combine's yield map, the planter's or sprayer's as-applied map, and soil conductivity maps can be laid over a field. Export the file from your monitor's software as a CSV with latitude and longitude columns, or as GeoJSON points. Then press the field, go down to **Data Layers**, and press **Import**. **Show** puts it on the map, red for low and green for high.

![A yield map over North Circle, green along the west side and red in the southeast](yield-map.png)

With both a yield map and an as-applied map for the same season, **Rate vs Yield correlation** compares them: did the ground that got more give more?

A file can be up to 10 MB, and a very large one is thinned to 5,000 points.
