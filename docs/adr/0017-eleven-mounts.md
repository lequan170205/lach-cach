# 17. Eleven ways to mount a keyboard

_What each mount does to the sound is calculated since [ADR 0019](0019-calculated-plates.md)._

## Context

The shop knew four mounts: gasket, leaf spring, top and tray. Builders tell more apart, because they choose a kit by it, and the makers do too. Some kits were also filed wrongly: in a Neo65 the soft pads hold the circuit board and not the plate, and a Class60 has silicone sleeves around its screws. Most of all, many kits come with the parts for a second mount, and the shop did not say so.

## Decision

**There are eleven, in the order of how firm they are:** integrated plate, tray, top, sandwich, bottom, isolated top, gasket, PCB gasket, leaf spring, O-ring and spring. In the first five, metal holds the plate. In the others, something soft does.

**What only sounds like a mount is not one.** "Plateless" is a keyboard without a plate, a "burger mount" is a way to isolate screws, "double gasket" is a brand's name for gaskets with more silicone in the case, and ball catches and magnets close the case. The page about mounts explains these words.

**A kit has one mount, and may have others.** `mount` is how it comes, and `otherMounts` lists only what everything is in the box for. Customers find a kit by any of them. An integrated plate cannot be swapped, so the builder offers no other plates there.

**The mount is part of the build.** It is one more word in the address, such as `sound=o-ring`. Unlike the plate and the foam, it is not for listening only: the checks and the building guide change with it, and whoever lets us build the keyboard is asked to write it into the note.

**Changing the mount does not change the recording.** Which recorded keyboard is played depends on how the kit comes. So what you hear when you switch is the mount alone, as nine numbers that are added like those of every other part (ADR 0016).

**Drawings, not a new 3D model.** A mount is hidden inside the case and is smaller than a keycap. Eleven cross-sections in the same colours show it better, and they move while a sound is playing, as far as the plate gives in that mount.

## Where it comes from

| Mount            | Kits in the shop with it                 | Sources                                                                          |
| ---------------- | ---------------------------------------- | -------------------------------------------------------------------------------- |
| Integrated plate | Drop CTRL V2                             | tomshardware.com, techpowerup.com                                                |
| Tray             | Tofu60 Redux, Holy60                     | kbdfans.com                                                                      |
| Top              | Athena 75, and Neo75, Neo80, Neo98, QK65 | kbdfans.com, qwertykeys.com, techpowerup.com, switchkeys.com.au, prototypist.net |
| Sandwich         | WIND X80, with a plate sold separately   | windstudio.store                                                                 |
| Bottom           | none                                     | only sold-out group buys were found                                              |
| Isolated top     | Class60 V2                               | kbdfans.com                                                                      |
| Gasket           | most of them                             | the makers                                                                       |
| PCB gasket       | Neo60 Core, Neo65, Lucky65 V2, Athena 75 | qwertykeys.com, switchkeys.com.au, weikav.com, kbdfans.com                       |
| Leaf spring      | QK80 MK2                                 | qwertykeys.com                                                                   |
| O-ring           | Bakeneko65 CNC, and Neo60 Core, Neo65    | cannonkeys.com, qwertykeys.com                                                   |
| Spring           | Akko SPR67                               | akkogear.eu                                                                      |

The order and the words about feel and sound follow the [guide by MonsGeek](https://www.monsgeek.com/blog/comprehensive-guide-to-keyboard-mounting-styles/), compared with those of [Akko](https://akkogear.eu/blogs/news/keyboard-mounting-style), [Keebdepot](https://keebdepot.com/guides/mounting-styles-explained) and [KBDfans](https://kbdfans.com).

## Trade-offs

- **Nobody has measured mounts.** The order is what builders agree on for typical kits. A gasket mount that is squeezed hard can be firmer than a good top mount. The page says so, and the size of each difference in sound is our estimate.
- The two kinds of springs, and the bottom mount, are rare. Fewer people have described them, so they are the least certain.
- The note at the checkout carries the chosen mount only if the customer writes it there. An order holds products, and the mount is none.
- Kits that were in the database before were corrected in migration 0012, unless somebody had changed them there.
