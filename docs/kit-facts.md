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

Collected in December 2026.

## What the light has to do with it

A switch has its light on one side. If that is the side away from the typist (north), the housing is taller there, and Cherry profile keycaps can touch it on the way down. akkogear.com and drop.com describe this. With the light on the near side (south) it does not happen. The builder mentions it only for kits whose light is known to be south.
