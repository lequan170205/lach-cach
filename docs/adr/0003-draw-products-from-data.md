# 3. Draw the products from data, as SVG

> Since ADR 0014, the shop shows pictures and a live view of 3D models. These drawings remain for products and colours without a picture, for browsers that cannot show 3D, and for the word on the error page.

## Context

The products are real (ADR 0013), but the photos of them belong to their makers and shops. The keyboard builder (ADR 0009) has to combine any kit, switch and keycaps into one picture.

## Decision

Each variant stores three colours and each kit stores its layout. The frontend draws the product from that. The positions of the keys are in `layouts.ts`, in key units.

The same data gives two views. The front view (`keyboard-art.tsx`) is for typing and building. The angled view (`solids.tsx`, with its projection in `isometric.ts`) is for showing products. The colour behind each product is computed from the same data, in `mat.ts`.

## Trade-offs

- It cannot show materials and light the way a photo does, and leaves out details such as the knob of a small board. The product page says that it is a drawing.
- In return, a new colour needs no new picture, and the builder reuses these exact components.
- SVG inside the HTML makes pages heavier: a list of 12 products is about 80 KB compressed. To stay there, identical shapes are drawn once and reused, and the drawing components are client components. Otherwise React would send each picture twice, once as HTML and once in the data next to it.
