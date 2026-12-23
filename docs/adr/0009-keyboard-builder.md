# 9. The keyboard builder

## Context

Customers choose a kit, switches and keycaps, and see the finished keyboard with its total price. Every choice has to respond instantly. Parts that do not fit must be blocked with a reason, and a build can be sent to a friend.

## Decision

**The link is the build.** `/builder?kit=…&switch=…&keycap=…` holds the SKUs of the three parts, and there is no table of saved builds. Sharing therefore needs no account, reloading loses nothing, and no old data has to be cleaned up. Every choice is a real `<a>`, so the page works before its scripts have loaded.

**The rules are pure functions that run in the browser.** `features/builder/build.ts` knows nothing about React or the network. The rules:

- A 3-pin kit takes only 3-pin switches. A 5-pin kit takes both.
- The keycap set needs every key of the kit's layout.
- The kit decides. After a change to a kit that does not fit, the other part is left out with a reason but stays in the link, so going back to the old kit brings it back.

The API does not check these rules on an order. A box of 5-pin switches on its own is a valid order, because the customer may have a kit at home. Prices and stock are always checked by the API (ADR 0004, 0005).

**The drawing gives the number of switches.** It is the number of keys in `layouts.ts`, so the picture and the bill cannot disagree.

**Choosing boxes of switches is a knapsack problem.** 82 keys can be 3 boxes of 35, 2 boxes of 70, or one of each. `boxes.ts` finds the cheapest combination in stock with dynamic programming. Taking the box with the lowest price per switch goes wrong when it leaves too many over. A test compares the result with trying every combination, on 300 cases.

**The size of a box belongs to the variant.** It used to belong to the product, so a box of 70 also said 35. Migration 0006 moved it.

**The server draws the preview picture.** A link sent in a chat shows that exact keyboard. The picture reuses the components of the page and becomes a PNG at `/builder/image`. The renderer does not know `color-mix()` from CSS, so the shades are computed in JavaScript (`art/colour.ts`) with the same OKLab formula.

**Web Audio synthesizes the typing sound** from the case material, the mounting, the type of switch and its force. There are no sound files to load. The page says that it is a simulation.

## Trade-offs

- The browser loads all parts on sale at once. That is fine for a few hundred products. More would need filtering by kit in the API.
- An old link can name a part that is no longer sold. The page says how many are missing and keeps the rest.
- The simulated sound shows only relative differences and does not replace a recording.
