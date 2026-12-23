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
| `esc`   | `#cf3820` | Main buttons and errors, like the Esc key on a keyboard |

Nobody picks the colour of a mat. [`matOf`](apps/web/src/features/catalog/art/mat.ts) takes the hue of the most vivid colour of the product and brings it to a lightness on which `ink` is readable. Secondary text on a mat is `ink/80`, not `muted`.

## Type

One typeface, Archivo. Headings are wide and heavy (`font-stretch: 118%`, 800). Prices always use `tabular-nums`. No small line of text above a heading.

## Buttons

`keycap` draws a button like a real key: the top sits inside four darker sides. When pressed, the top sinks and the outline stays where it is. A screen has at most one `keycap-primary`.

Only things to press look like keys. Filters, sorting and navigation are text links, and the current one is underlined.

## Layout

- `.page` is one column of at most 76rem. `.bleed` goes from edge to edge, with its text still aligned to the rest of the page.
- Space and 2px `ink` lines group things. No cards inside cards.
- The home page and the product pages may be colourful. The builder, cart and checkout hold back so that people can concentrate.
- Help pages are text only. The first sentence answers the question, the details follow.
- The admin area shares the colours and buttons, without the large mats.

## Motion

There are three animations, and each explains one thing: keys sink as you type, colour spreads from left to right when the build changes, and the keyboard comes apart as you scroll. All of them are off when the device asks for reduced motion.
