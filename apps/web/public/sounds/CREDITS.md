# Recordings of real keyboards and switches

Every file in this folder was cut from a recording that the people below made and published. `scripts/build-sounds.mjs` picks single key presses and brings them to the same level. The shop then plays a keyboard and a switch together, filtered so that they fit each other. [ADR 0013](https://github.com/lequan170205/lach-cach/blob/main/docs/adr/0013-real-products-and-sounds.md) explains how.

## Complete keyboards

| File            | What was recorded                                                                     | Recorded by                                                                                                                        | Licence                                                   |
| --------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `rainy-75`      | Rainy 75: aluminium case, gasket mount, PBT keycaps                                   | Techrul, [sound 815614](https://freesound.org/people/Techrul/sounds/815614/)                                                       | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ikki68-aurora` | ikki68 Aurora: polycarbonate case, gasket mount, PBT keycaps, hand-lubed Wuque Browns | Reina0613, [sound 709460](https://freesound.org/people/Reina0613/sounds/709460/)                                                   | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `whitefox`      | WhiteFox: aluminium case and plate, PBT keycaps, Hako Violets                         | grcekh, [sound 546167](https://freesound.org/people/grcekh/sounds/546167/), cut by [patter](https://github.com/SupernovaIa/patter) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `leobog-hi75`   | LEOBOG Hi75: aluminium case, gasket mount, LEOBOG Reapers                             | Josh W. Comeau, [button-sounds](https://github.com/joshwcomeau/button-sounds)                                                      | MIT                                                       |

The Hi75 was recorded in a room without any echo. The script adds a quiet, short one to it, as loud as that of the desks in the other three recordings.

## Switches

| Files                                                                                                                                                                                                   | Recorded by                                                                                                                  | Licence                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `alpaca-v2`, `cherry-mx-black`, `cherry-mx-blue`, `cherry-mx-brown`, `drop-holy-panda-x`, `gateron-ink-black-v2`, `gateron-ink-red-v2`, `kailh-box-navy`, `novelkeys-cream`, `zealpc-turquoise-tealios` | Thomas Lai, [kbsim](https://github.com/tplai/kbsim)                                                                          | MIT                                                           |
| `kailh-box-silent-pink` (in a UHK 60 v2), `leobog-reaper` (in a LEOBOG Hi75), `nuphy-raspberry` (in a NuPhy Halo75 V2)                                                                                  | Josh W. Comeau, [button-sounds](https://github.com/joshwcomeau/button-sounds)                                                | MIT                                                           |
| `cherry-mx-red`, `everglide-crystal-purple`, `everglide-oreo`                                                                                                                                           | Keyboard sounds from Mechvibes (https://mechvibes.com), Hai Nguyen                                                           | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)     |
| `cherry-mx-clear`                                                                                                                                                                                       | [humi74](https://freesound.org/s/412926/), prepared by [Mechanify](https://github.com/abraraltaf92/mechanify)                | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `kailh-box-jade`                                                                                                                                                                                        | [el_boss](https://freesound.org/people/el_boss/sounds/643558/), prepared by [Clackety](https://github.com/mturilin/clackety) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `cherry-mx-silent-red`                                                                                                                                                                                  | [bonesawmgraw](https://freesound.org/people/bonesawmgraw/sounds/572977/)                                                     | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `gateron-pro-black`                                                                                                                                                                                     | [el_boss](https://freesound.org/s/643559/), prepared by [Mechanify](https://github.com/abraraltaf92/mechanify)               | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

The files were changed: cut, set to the same level, and filtered as if all of them had been recorded in the same place. The keyboards were also corrected towards what many other recordings have in common, see [ADR 0018](https://github.com/lequan170205/lach-cach/blob/main/docs/adr/0018-calibrated-with-recordings.md). Those others were only measured, and none of them is in these files.

Good to know:

- Some recordings have no long keys. The space bar in `whitefox` is the one of the Rainy 75 by Techrul. The long keys in `cherry-mx-blue` are from Mechvibes by Hai Nguyen (CC BY 4.0), those in `cherry-mx-clear` and `gateron-pro-black` from the MX Brown and the Ink Black by Thomas Lai (MIT), those in `kailh-box-jade` from his BOX Navy (MIT), and those in `cherry-mx-silent-red` from the Silent Pink by Josh W. Comeau (MIT). All were filtered to fit.
- The recordings by Thomas Lai are from 2020. The Holy Panda, the Cherry MX and the Gateron Ink switches on sale today may be a later version of what he recorded.
- The original files say nothing about how loud the switches are compared with each other. All are set to the same level, and the silent switches 9 dB lower, which is an estimate.

## kbsim

> Copyright (c) Thomas Lai
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## button-sounds

> MIT License
>
> Copyright (c) 2026-present Josh Comeau
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
