# 19. Plates and mounts are calculated, and ringing is calibrated

## Context

[ADR 0018](0018-calibrated-with-recordings.md) left two things open. How long the recorded keyboards ring was measured but not corrected, so the lows rang for 37 ms, and in real keyboards with foam for 25. And what a plate or a mount changes was written down by hand, after what builders say.

Better data was looked for first, above all pairs of recordings where only the plate or the mount differs. There is none that could be used. The best candidates were recordings on Deskthority, which asks robots to stay away, and the comparisons by Click and Thock, which are videos on YouTube.

## Decision

**How long it rings is corrected like the spectrum.** Each recorded keyboard is taken as far from the average as other people would hear it too, in four ranges of pitch, and gets more or less damping from the moment the key lands. The recordings of switches are only ever shortened, because what rings in them is the keyboard that they were in. Clicky ones stay as they are: the click and the landing are two sounds. [A test](../../apps/web/scripts/calibration.spec.ts) hides each of 61 recordings once: calibrated, the guess is wrong by a factor of 1.62, and another recording of the same model by 1.80.

**A plate is calculated as a sheet that bends.** [`vibration.ts`](../../apps/web/src/features/sound/vibration.ts) takes the plate, the circuit board and the switches as one sheet, in the size of the kit, and adds up the 286 ways in which it can swing. Its edge is held by something as stiff as screws, foam or springs are. What gets through the edge makes the case sound along. All of this runs in the browser, in about 2 ms for each combination.

| What goes in                                                      | From                                         |
| ----------------------------------------------------------------- | -------------------------------------------- |
| Stiffness and weight of the materials, size of the kits           | Common tables, and the makers                |
| How fast a keyboard with foam fades                               | Our measurements                             |
| Damping of the plastics, stiffness of pads and springs            | Assumed, in the range that is usual for them |
| How much the holes weaken a plate, how firmly a switch sits in it | Assumed                                      |

**What comes out:**

- **Plates differ less than people say.** The circuit board is behind every plate and is stiffer than any plastic one. Plastic plates take away 2 dB of the highest notes. Brass is about 3 dB quieter than aluminium, because it is heavy. Carbon fibre and aluminium, or polycarbonate and POM, are nearly the same, and the builder says "hardly changes".
- **Mounts differ more.** With screws, the middle and high notes are 3 to 5 dB louder than with gaskets, because the case sounds along. On springs, the plate bounces as a whole, which adds up to 7 dB in the lowest notes. Pads around the plate, pads around the circuit board and an O-ring are close to each other.

## Does it come closer to real keyboards?

Compared as in ADR 0018, with everything that is in the shop now:

| Kit         | Recordings | Before | After  |
| ----------- | ---------- | ------ | ------ |
| Keychron Q3 | 2          | 7.2 dB | 6.4 dB |
| AULA F75    | 2          | 5.0 dB | 5.0 dB |
| Rainy 75    | 4          | 5.9 dB | 5.6 dB |

Again, the first two were not used for anything and the last one was. The lows of a typical kit now ring for 26 ms instead of 38. How long the Rainy 75 and the LEOBOG Hi75 ring is closer to their recordings than before. For the AULA F75 it is farther off, by a factor of 2.4 instead of 2.0: its two recordings ring for 48 and 83 ms in the lows, much longer than most.

Two recordings of one keyboard are not a proof. They only show that the calculation is not worse than the table it replaces.

## How much depends on the assumptions

Each of them was changed by a factor of 1.5 to 4. The direction of every change above stayed the same. The size moved by up to 2.2 dB, most of all with how long the case rings and with how firmly a switch sits in a plastic plate.

## Trade-offs

- **It is calculated and not measured.** The page about mounts and the builder say so. One recording of the same keyboard with two plates would tell more than all of this.
- Some words of the builder contradict what people say online, for example that brass and aluminium sound very different. Where both disagree, the page about mounts still quotes the builders, and the sound follows the calculation.
- Left out: that a flexible plate feels softer and is hit differently, cuts in the plate, how tight the screws are, and the ringing of the case itself.
- Tape, case materials and the shapes of keycaps are still estimates.
