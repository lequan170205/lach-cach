# 13. Real products and recorded sounds

## Context

The shop started with invented products and a sound that was computed from their specs. Whoever knows keyboards noticed both at once. The shop should show products people really buy, and a switch should sound like that switch.

## Decision

**The catalogue lists real products** with the specs of their makers and rounded prices from December 2026. They were chosen from what sells and what people listen to: the monthly list of best-selling switches on kbd.news, the most played sounds on Mechvibes, and what shops in Vietnam sell most.

**A switch is only on sale here if it can be heard.** That needs a recording with a licence that allows it. It leaves out some best-sellers, such as the Gateron Oil King, because no recording of them with a clear licence was found.

**The sounds are recordings of real switches,** made by Thomas Lai (kbsim), Josh W. Comeau (button-sounds) and Mechvibes. Their names are next to the button that plays them, and their licences are in [`CREDITS.md`](../../apps/web/public/sounds/CREDITS.md). The page also says what was recorded, and the year where the switch may have changed since.

**A script cuts them, and the result is committed.** `apps/web/scripts/build-sounds.mjs` fetches the recordings at a fixed commit, cuts single presses and releases at the moment the sound begins, and brings all switches to the same level. It adds no effects. Each switch becomes one FLAC file of 26 to 92 KB with a list of where each clip starts. MP3 would be smaller, but adds a short silence at the start that browsers treat differently, and a key would seem to lag.

**A key sounds twice, and always the same.** Going down and coming up are separate clips, so holding a key sounds right. Each key keeps its own clip, while the space bar and wide keys have theirs. A file is loaded when the pointer reaches the button.

**The old products are archived, not deleted.** Old orders point to them, and cancelling such an order still puts its items back (migration 0009).

**The shop says what it is.** The brands are real now, so the footer and the checkout say that this is a personal project without any connection to them, that nobody is charged and that nothing is shipped. Search engines get no prices.

## Trade-offs

- The recordings come from different rooms and microphones. They show the character of a switch, not how two of them compare under the same conditions.
- How loud a switch is cannot be heard. The silent one is played 9 dB lower, which is an estimate.
- The prices do not follow the market. They are changed by hand in the admin area.
- A new switch added in the admin area has no sound until someone adds a recording.
