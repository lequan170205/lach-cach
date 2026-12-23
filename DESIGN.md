# Design

The idea: **every product lies on a desk mat in its own colour**. The rest of the page stays quiet so that the products stand out.

The values are in [`globals.css`](apps/web/src/app/globals.css).

## Colour

| Name    | Value     | Used for                                                |
| ------- | --------- | ------------------------------------------------------- |
| `desk`  | `#e4e9ef` | The page                                                |
| `tile`  | `#f3f6f9` | Blocks on the page: order summary, part cards           |
| `line`  | `#c5ceda` | Thin lines, borders of inputs                           |
| `ink`   | `#17233a` | Text, bold lines, the footer                            |
| `muted` | `#4f5d75` | Secondary text, only on `desk` and `tile`               |
| `esc`   | `#bf311b` | Main buttons and errors, like the Esc key on a keyboard |

Nobody picks the colour of a mat. [`matOf`](apps/web/src/features/catalog/art/mat.ts) takes the hue of the most vivid colour of the product and brings it to a lightness on which `ink` is readable. Secondary text on a mat is `ink/80`, not `muted`.

## Pictures

Products are shown as pictures taken from 3D models in their real size ([ADR 0014](docs/adr/0014-real-kits.md)). They all have the same camera and the same light, and no background: the mat is the background, with the shadow of the product on it.

- Kits lie at an angle, keycaps show the corner around Enter, switches come in threes.
- A whole keyboard is seen from where one sits when typing.
- Where a keyboard can be turned around, it starts in exactly the position of the picture that it replaces.
- A colour that nobody has taken a picture of is shown as a drawing (`product-drawing.tsx`), until somebody does.

## Type

One typeface, Archivo. Headings are wide and heavy (`font-stretch: 118%`, 800). Prices always use `tabular-nums`. No small line of text above a heading.

## Buttons

`keycap` draws a button like a real key: the top sits inside four darker sides. When pressed, the top sinks and the outline stays where it is. A screen has at most one `keycap-primary`.

Only things to press look like keys. Filters, sorting, steps and navigation are text links, and the current one is underlined. A choice that takes more than a word to explain (who builds it, the answers in the finder) is a tile, and the chosen one has a 3px `ink` ring.

## Layout

- `.page` is one column of at most 76rem. `.bleed` goes from edge to edge, with its text still aligned to the rest of the page.
- Space and 2px `ink` lines group things. No cards inside cards.
- The home page and the product pages may be colourful. The cart and checkout hold back so that people can concentrate.
- The builder, the finder and the guide share one frame (`studio-frame.tsx`): the desk with the live keyboard stays in sight, and only the panel next to it scrolls. On a phone the desk sticks to the top. The dark bar with the total and the next step is always within reach.
- Help pages are text only. The first sentence answers the question, the details follow.
- The admin area shares the colours and buttons, without the large mats.

## Motion

There are three animations, and each explains one thing: keys sink as you type, new parts drop onto the board from left to right when the build changes, and the keyboard comes apart as you scroll or press “Inside”. All of them are off when the device asks for reduced motion. The keyboard never turns by itself, only when someone drags it.
