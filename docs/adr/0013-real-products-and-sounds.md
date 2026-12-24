# 13. Real products and recorded sounds

## Context

The shop started with invented products and a sound that was computed from their specs. Whoever knows keyboards noticed both at once. The shop should show products people really buy, and a switch should sound like that switch.

## Decision

**The catalogue lists real products** with the specs of their makers and rounded prices from December 2026. They were chosen from what sells and what people listen to: the monthly list of best-selling switches on kbd.news, the most played sounds on Mechvibes, and what shops in Vietnam sell most.

**A switch without a recording borrows one.** At first only switches with an openly licensed recording were on sale, which left out best-sellers such as the Gateron Oil King. [ADR 0016](0016-every-detail-is-heard.md) replaces that rule: such a switch is played by the recorded one that is built most like it, and the page says so.

**The sounds are recordings of real keyboards and real switches.** Most of what one hears of a keyboard is its case, its plate and the desk below, so a switch that was recorded alone sounds thin. Every key therefore plays two recordings at the same time:

- _A complete keyboard that is built like the chosen kit._ There are four: aluminium with a gasket mount (Rainy 75), aluminium with a tray or top mount (WhiteFox), plastic (ikki68 Aurora), and the LEOBOG Hi75, which the shop sells itself. The case material and the mount in the specs decide, so a kit added in the admin area has a sound too.
- _The chosen switch._

**Each recording is filtered to fit the other.** The script compares the spectrum of a switch with the average of five linear switches from the same series of recordings. The microphone and the room are the same for all of them, so what remains is the switch. That difference is a short filter for the keyboard. In the same way every keyboard has a filter for the switches, and ABS keycaps have one for both, measured on three switches that were recorded with ABS and with PBT. A clicky switch clicks first and hits the bottom a few milliseconds later.

**Both land at the same time.** Recordings do not all begin with the hit: some switches are heard for up to 30 ms on their way down. Played from their starts, a keyboard and a switch would be two hits, and a space bar sounded like two keys. So the list says when the key lands in each clip, and the one that takes longer starts first. The space bar of the silent switch touches down twice in its recording, 8 ms apart, so its clips begin at the second one.

**A real combination is left alone.** The Hi75 was recorded with Reapers in it. Whoever picks these two hears that recording, without any filter.

**The page says what is playing:** which keyboard and which switches were recorded, by whom, with the year where a switch may have changed since. The licences are in [`CREDITS.md`](../../apps/web/public/sounds/CREDITS.md).

**A script cuts them, and the result is committed.** `apps/web/scripts/build-sounds.mjs` fetches the recordings at a fixed commit, cuts single presses and releases at the moment the sound begins, brings all of them to the same level and computes the filters. Each keyboard and each switch becomes one FLAC file of 26 to 150 KB with a list of where each clip starts and when its key lands. The browser only has to play them, with the filters in its own convolver. A new cut changes the address of the files, because browsers keep them for a week. MP3 would be smaller, but adds a short silence at the start that browsers treat differently, and a key would seem to lag.

**A key sounds twice, and each key like itself.** Going down and coming up are separate clips, so holding a key sounds right. Each key keeps its own clip and its place between left and right. Its strength and pitch vary a little, as they do with fingers. The space bar takes turns between its clips, because it is pressed so often that one clip would sound like a machine. A file is loaded when the pointer reaches the button, and the page says so if that fails.

**Missing long keys are borrowed.** The author of the WhiteFox recording does not say which key is which, and none is a space bar for certain. So it uses the one of the Rainy 75, which is aluminium too, filtered with the difference between the two keyboards. Three switches borrow their long keys the same way: the MX Blue from another recording of it, the MX Clear from the MX Brown, and the Gateron Pro Black from the Ink Black. Each stays as loud next to a letter as it was recorded.

**No build wins by being louder.** Of two sounds, people tend to prefer the louder one. The script therefore stores how loud each recording and filter is in every third of an octave, weighted the way people hear. From that the page computes how loud a build would be, and takes away four fifths of the difference to the usual one.

**The old products are archived, not deleted.** Old orders point to them, and cancelling such an order still puts its items back (migration 0009).

**The shop says what it is.** The brands are real now, so the footer and the checkout say that this is a personal project without any connection to them, that nobody is charged and that nothing is shipped. Search engines get no prices.

## Trade-offs

- Nobody recorded all these switches in all these kits. The mix comes close, but it is not a recording of that very keyboard. In the browser its spectrum and its fading lie in the range of the real keyboards it was compared with. That says nothing about whether two people would call them the same.
- The AULA F75 sounds warmer in reality than the plastic keyboard that stands in for it.
- A larger kit is played a little lower, by at most 4 %. This is an estimate.
- How loud a switch or a kit is can hardly be heard, on purpose. Silent switches are played 9 dB lower, which is an estimate.
- The prices do not follow the market. They are changed by hand in the admin area.
