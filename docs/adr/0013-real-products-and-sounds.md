# 13. Real products and recorded sounds

## Context

The shop started with invented products and a sound that was computed from their specs. Whoever knows keyboards noticed both at once. The shop should show products people really buy, and a switch should sound like that switch.

## Decision

**The catalogue lists real products** with the specs of their makers and rounded prices from December 2026. They were chosen from what sells and what people listen to: the monthly list of best-selling switches on kbd.news, the most played sounds on Mechvibes, and what shops in Vietnam sell most.

**A switch is only on sale here if it can be heard.** That needs a recording with a licence that allows it. It leaves out some best-sellers, such as the Gateron Oil King, because no recording of them with a clear licence was found.

**The sounds are recordings of real keyboards and real switches.** Most of what one hears of a keyboard is its case, its plate and the desk below, so a switch that was recorded alone sounds thin. Every key therefore plays two recordings at the same time:

- _A complete keyboard that is built like the chosen kit._ There are four: aluminium with a gasket mount (Rainy 75), aluminium with a tray or top mount (WhiteFox), plastic (ikki68 Aurora), and the LEOBOG Hi75, which the shop sells itself. The case material and the mount in the specs decide, so a kit added in the admin area has a sound too.
- _The chosen switch._

**Each recording is filtered to fit the other.** The script compares the spectrum of a switch with the average of five linear switches from the same series of recordings. The microphone and the room are the same for all of them, so what remains is the switch. That difference is a short filter for the keyboard. In the same way every keyboard has a filter for the switches, and ABS keycaps have one for both, measured on three switches that were recorded with ABS and with PBT. A clicky switch clicks first and hits the bottom a few milliseconds later.

**A real combination is left alone.** The Hi75 was recorded with Reapers in it. Whoever picks these two hears that recording, without any filter.

**The page says what is playing:** which keyboard and which switches were recorded, by whom, with the year where a switch may have changed since. The licences are in [`CREDITS.md`](../../apps/web/public/sounds/CREDITS.md).

**A script cuts them, and the result is committed.** `apps/web/scripts/build-sounds.mjs` fetches the recordings at a fixed commit, cuts single presses and releases at the moment the sound begins, brings all of them to the same level and computes the filters. Each keyboard and each switch becomes one FLAC file of 26 to 130 KB with a list of where each clip starts. The browser only has to play them, with the filters in its own convolver. A new cut changes the address of the files, because browsers keep them for a week. MP3 would be smaller, but adds a short silence at the start that browsers treat differently, and a key would seem to lag.

**A key sounds twice, and always the same.** Going down and coming up are separate clips, so holding a key sounds right. Each key keeps its own clip and its place between left and right, while the space bar and wide keys have theirs. Only the strength varies a little, as it does with fingers. A file is loaded when the pointer reaches the button.

**The old products are archived, not deleted.** Old orders point to them, and cancelling such an order still puts its items back (migration 0009).

**The shop says what it is.** The brands are real now, so the footer and the checkout say that this is a personal project without any connection to them, that nobody is charged and that nothing is shipped. Search engines get no prices.

## Trade-offs

- Nobody recorded all fourteen switches in all eleven kits. The mix comes close, but it is not a recording of that very keyboard. In the browser its spectrum and its fading lie in the range of the real keyboards it was compared with. That says nothing about whether two people would call them the same.
- Foam, plate and stabilisers differ between kits with the same specs, and the shop does not know them. The AULA F75 sounds warmer in reality than the plastic keyboard that stands in for it.
- A larger kit is played a little lower, by at most 3.5 %. This is an estimate.
- How loud a switch is cannot be heard. The silent one is played 9 dB lower, which is an estimate.
- The prices do not follow the market. They are changed by hand in the admin area.
- A new switch added in the admin area has no sound until someone adds a recording.
