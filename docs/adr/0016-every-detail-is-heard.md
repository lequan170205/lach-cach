# 16. Every detail of a build is heard

## Context

A build used to have three sounds in it: one of four recorded keyboards, a recorded switch, and whether the keycaps are ABS. Two sets of PBT keycaps sounded the same, and so did a brass and a polycarbonate plate. People who build keyboards change exactly these things, because they hear them. The catalogue was also small, since a switch needed a recording to be on sale.

## Decision

**What a part does to the sound is a list of nine numbers:** how many decibels louder or quieter it makes seven wide ranges from low to high, and two narrow ones that ring, the hollow note of an empty case and the ping of a metal plate. The parts of a build are added up in [`tone.ts`](../../apps/web/src/features/sound/tone.ts), and the browser plays the recordings through nine filters with the result.

**Only differences count.** What the recorded keyboard has too cancels out. A build that was recorded as it is stays untouched, which a test makes sure of.

**The numbers follow from the parts, not from a list of products.** The kit gives its case, mount, plate and size. A switch gives the plastics of its housing and stem, its travel and its spring. For keycaps the weight of a key is computed from the shape, the thickness and the density of the plastic: a heavy cap knocks deeper, and a tall one has more air below it. The rows of a sculpted set also differ a little in pitch. A product added in the admin area therefore sounds like something at once.

**What is inside can be tried out.** The builder has a step for the plate, the foam, tape, lube, the stabilisers and the desk. It says what each choice does and plays it. The choice is one short word in the address, for example `sound=brass.no-foam`, so it stays in a shared link. It never changes the price: the shop sells no loose plates, and the page says so.

**A switch without a recording borrows the closest one.** Dampers count most, then the feel, then spring, travel and plastics. What still differs is added as a tone. The page names the switch that is really playing.

**The new facts are optional.** Plate, plastics and thickness are only filled in where a maker or a shop publishes them. Products that were on sale before got theirs in migration 0011.

## Trade-offs

- **The numbers are estimates.** Nobody has published measurements of single parts. They follow from how stiff, heavy and damped a material is, and from what builders agree on. The direction should be right, the size may not be. Only ABS against PBT was measured, on three switches. The page says this.
- Tests make sure that every option differs from every other by at least one decibel somewhere, or half of that for neighbouring keycap shapes. That shows that something changes, not that it changes as in reality.
- Two switches with the same numbers and plastics sound the same, such as the Gateron Baby Kangaroo and the Jupiter Banana.
- Nine filters for each sound cost a little time, so the browser keeps at most 24 builds ready.
