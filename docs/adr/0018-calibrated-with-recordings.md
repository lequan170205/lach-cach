# 18. The sound is calibrated with 148 recordings

_Ringing was corrected later, and plates and mounts are calculated now, see [ADR 0019](0019-calculated-plates.md)._

## Context

Each keyboard in the shop was heard as one person recorded it. A recording is a keyboard, and also a microphone, a room and a desk. A Rainy 75 on a hollow desk sounded boomy, and 17 other kits that borrow its sound were boomy too. What foam, grease and ABS keycaps do was estimated or measured on three switches, and an empty case always rang at the same two pitches, whatever its size.

## What was measured

[`measured.json`](../../apps/web/scripts/measured.json) has the numbers of 148 recordings, 6,084 key presses, by about 50 people: how loud each third of an octave is, and how long four ranges ring. For each it has a link to where it is published. They came out of a search through the descriptions of 505,618 sounds and through a few hundred sound packs on GitHub. Copies, synthetic sounds and sounds of other things were left out.

**Only numbers are taken from most of them.** Whatever is played in the shop has an open licence and is listed in [`CREDITS.md`](../../apps/web/public/sounds/CREDITS.md). Not used at all: the newer sounds on Freesound, which asks robots to stay away, and the downloads of Mechvibes, most of which are for personal use.

**The place is louder than the keyboard.** Two people who recorded the same model are 6.6 dB apart on average, which is hardly closer than two different keyboards. So one recording cannot tell what a keyboard sounds like.

## Decision

**A recording is believed as far as others would hear the same.** [`calibration.mjs`](../../apps/web/scripts/calibration.mjs) computes from all recordings how much of a difference is the place and how much the keyboard, for each third of an octave. The rest is taken from the average of keyboards with foam. The more people recorded a model, the more of its own sound stays. The script that cuts the sounds applies this to the four keyboards, and to the switches that were recorded away from the others.

**Tested on recordings it has not heard.** Each of 61 recordings is hidden once and guessed from the others:

| Guess                                        | Wrong by |
| -------------------------------------------- | -------- |
| Another recording of the same model, as is   | 6.6 dB   |
| The average of all keyboards                 | 5.4 dB   |
| The same recordings of the model, calibrated | 5.2 dB   |

[A test](../../apps/web/scripts/calibration.spec.ts) repeats this in CI. The whole chain, with filters and mixing, compared with real recordings of kits in the shop:

| Kit         | Recordings | Before  | After  |
| ----------- | ---------- | ------- | ------ |
| Keychron Q3 | 2          | 12.7 dB | 7.2 dB |
| AULA F75    | 2          | 5.7 dB  | 5.0 dB |
| Rainy 75    | 4          | 9.6 dB  | 5.9 dB |

The first two were not used for the sounds. Those of the Rainy 75 were, so that row says less.

**Foam goes the other way in the bass.** One keyboard was recorded before and after it was filled with foam, and 24 keyboards without foam can be compared with 28 that have it. Both say that an empty case has less bass, not more, and rings longer. The model had it wrong. Grease takes away more of the highest notes than we thought. Of ABS keycaps, four pairs agree only that they are brighter above 5 kHz, so only that is kept.

**What rings depends on the kit.** The air in a case swings between its walls, so the pitch follows from the width and depth in millimetres that the shop has for the 3D models. A plate rings at a pitch that follows from how fast sound is in its material. No two kits sound exactly the same any more.

**Two more switches are recordings now:** the Kailh BOX Jade, and the Cherry MX Silent Red, which the MX2A Silent Red borrows.

## Tried and left out

- An Epomaker SK71 filled with foam as the sound of kits with an ABS case. It was farther from real recordings of the AULA F75 (6.3 dB) than the calibrated Aurora (5.0 dB).
- The plastics of a switch housing. Predictions for switches from the same room did not come closer to the recordings, except for the blend in the Gateron Inks. The other numbers were halved instead of removed, because the recordings do not show the opposite either.

## Trade-offs

- **The average is a safe guess.** Calibrated keyboards are more alike than their recordings were. Part of what is lost may have been real.
- The gain over the plain average of all keyboards is small. With one or two recordings of a model, not much more can be known.
- Mounts, plates, tape and the shapes of keycaps are still estimates. No pair of recordings was found where only one of them changes.
- How long the recorded keyboards ring was measured, and not corrected.
- The foam model is based on one keyboard and on two groups that also differ in age and in other parts.
