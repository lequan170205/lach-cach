# 14. Kits as 3D models in their real size

## Context

Since ADR 0013 the shop sells real products, but it still showed them as flat drawings (ADR 0003). All kits with the same layout looked alike, and nobody could see what they would get: how thick the case is, how it is rounded, where the knob sits, how the board looks from behind.

Photos would solve that, but they belong to the makers and shops. So do the logos and the CAD files that some makers offer to their customers.

## Decision

**The products are modelled in code, in millimetres.** Width, depth, front height and angle of a case are the ones that its maker or a shop publishes. The layout follows the real one key by key, which is why the Q1 Max now needs 81 switches and not 82. Corners, edges and the gaps between groups of keys are judged from photos. Everything else follows from standards: 19.05 mm between keys, 14 mm holes, the pins of an MX switch, the heights of the rows of a Cherry, OEM, SA or XDA keycap. The code is in [`features/model`](../../apps/web/src/features/model), and the sizes are in `kits.ts`.

**One model, used twice:**

- _Live in the browser_, with three.js, wherever a keyboard is worth touching: the home page, the builder, the typing test, and a button on the page of each kit. It turns when it is dragged and types when it is typed on.
- _As pictures_ for everything else. A script exports the same models and Blender takes pictures of them, with light that bounces and soft shadows. A list of twelve products needs no 3D code at all.

Both use the camera in `camera.ts`. The picture is there first, and the live keyboard takes its place in the same position.

**The live view only runs where it runs well.** Its code is loaded when the keyboard is about to be seen and the page has nothing else to do. It draws a frame when something changes and is idle otherwise. Without a graphics card the picture stays. Keys cannot go down in a picture, so a drawing takes its place as soon as somebody types.

**The pictures are committed.** `apps/web/scripts/pictures/make.mjs` compares each model, camera and light with what it was when the picture was taken, and only takes those that changed. The product and its shadow are taken apart, because a soft shadow needs only a quarter of the size. The whole catalogue still takes more than an hour on four cores, which is too long for CI. A test fails if a product in the seed has no picture.

**A new product has a drawing until it has a picture.** The admin area can add products and change colours at any time. The shop looks a picture up by its colours, so it never shows the wrong one. A kit without sizes gets a common shape for its layout and material.

**Nothing comes from the brands.** There are no logos on the models, and the page says that these are renderings and not photos. The letters on the keycaps are set in Open Gorton, which is openly licensed ([credits](../../apps/web/public/fonts/CREDITS.md)).

## Trade-offs

- These are models by someone who has only seen photos. Small details differ from the real thing: screws, engravings, the weight on the bottom, the finish of the metal.
- The front height was not published for every kit. Where it was missing, it is judged from photos taken from the side.
- three.js adds about 150 KB of compressed code on pages with a live keyboard. It is loaded after everything else.
- The pictures add several megabytes to the repository, and again whenever a model changes that many of them show.
- The live view has simpler light than the pictures. Shadows on the desk are painted, and no light bounces between keycaps.
