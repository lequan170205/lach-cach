# Where the facts about kits come from

The builder says how heavy a keyboard gets, how large its battery is, on which side of the switch the light sits, and whether the stabilisers are in the box. Those facts are in [`kit-facts.ts`](../apps/web/src/features/builder/kit-facts.ts). A fact is only there if somebody publishes it for exactly that kit. Where nobody does, the page leaves it out, or says that it could not be confirmed.

"Built" is the weight with switches and keycaps, "bare" that of the kit alone. They are not comparable, so the page always says which one it is.

| Kit             | Weight       | Battery      | Light | Stabilisers                        | Sources                                                                      |
| --------------- | ------------ | ------------ | ----- | ---------------------------------- | ---------------------------------------------------------------------------- |
| Keychron Q1 Max | 1724 g built | 4000 mAh     | south | included                           | keychron.com (weight, light), kitguru.net review (battery, stabilisers)      |
| Keychron Q3 Max | 2045 g built |              |       |                                    | Keychron Q3 Max review on malaysia.news.yahoo.com                            |
| Keychron V1 Max |              |              | south |                                    | keychron.com                                                                 |
| MonsGeek M1 V5  | 1750 g bare  | 8000 mAh     | south | included                           | computerlounge.co.nz, akkogear.de, akkogear.eu                               |
| LEOBOG Hi75     | 1230 g bare  |              |       |                                    | goblintechkeys.com                                                           |
| Zuoya GMK67     | 710 g bare   |              | south | included                           | pantheonkeys.com, whatgeek.com                                               |
| Neo65           | 1320 g built | 2 × 2200 mAh |       | a free gift that is not guaranteed | qwertykeys.com, divinikey.com (weight, battery), monacokeys.de (stabilisers) |
| QK65 V2 Classic |              |              |       | included                           | keeb-finder.com, prototypist.net                                             |
| Tofu60 Redux    |              |              |       | included                           | kbdfans.com                                                                  |
| AULA F75        |              |              |       |                                    | nothing found for the kit without switches                                   |
| Neo80 V2        |              |              |       |                                    | nothing found for this version                                               |
| Keychron Q2 Max | 1528 g built | 4000 mAh     |       |                                    | keychron.com                                                                 |
| Keychron Q5 Max | 2215 g built | 4000 mAh     |       |                                    | keychron.com                                                                 |
| Keychron V3 Max | 895 g built  | 4000 mAh     |       |                                    | keychron.com                                                                 |
| Keychron V5 Max | 925 g built  | 4000 mAh     |       |                                    | keychron.com                                                                 |
| Neo60 Core      | 1530 g built | 4400 mAh     |       |                                    | qwertykeys.com                                                               |
| Neo75           | 1459 g bare  | 4400 mAh     |       |                                    | qwertykeys.com                                                               |
| Neo98           | 1798 g bare  | 4400 mAh     |       |                                    | qwertykeys.com                                                               |
| QK80 MK2        | 2200 g built | 8000 mAh     |       |                                    | qwertykeys.com                                                               |
| Lucky65 V2      | 1200 g bare  | 3750 mAh     | south | included                           | weikav.com, mechmods.co.uk                                                   |
| Rainy 75        | 1800 g bare  |              | south |                                    | wiki.wobkey.com, keyboardverdict.com                                         |
| AULA F99 Pro    |              | 8000 mAh     |       |                                    | epomaker.com                                                                 |
| Athena 75       | 2200 g built |              |       | included                           | kbdfans.com                                                                  |
| Class60 V2      | 2450 g built |              |       |                                    | kbdfans.com                                                                  |
| Bakeneko65 CNC  | 942 g bare   |              |       | included                           | cannonkeys.com                                                               |
| CTRL V2         | 964 g bare   |              |       |                                    | techpowerup.com                                                              |
| SPR67           |              |              |       |                                    | akkogear.eu, which names no weight                                           |
| WIND X80        |              |              |       |                                    | windstudio.store, which names no weight                                      |

Collected in December 2026. The AULA F87 Pro and F99 Pro and the Rainy 75 are mostly sold with switches and keycaps. The weights found for the two AULA boards are for those, and do not say so clearly, so they are left out.

## Shapes

The width, depth, front height and angle of a kit in [`kits.ts`](../apps/web/src/features/model/kits.ts) are the maker's. Where the keys are was read from photos. Two details are not certain: shops say that the Lucky65 V2 has 66 keys, but not which ones are on the right, and the front height of the AULA boards, the Athena 75 and the Rainy 75 is estimated from the height of the back and the angle.

Of the Bakeneko65 only the size of the older, cast version is published. The front height and the angle of the CTRL V2 are read from photos.

## What the light has to do with it

A switch has its light on one side. If that is the side away from the typist (north), the housing is taller there, and Cherry profile keycaps can touch it on the way down. akkogear.com and drop.com describe this. With the light on the near side (south) it does not happen. The builder mentions it only for kits whose light is known to be south.
