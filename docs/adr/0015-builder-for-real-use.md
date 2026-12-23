# 15. A builder for people who really build

## Context

The builder of ADR 0009 answered one question: do these three parts go together, and what do they cost? Whoever builds a keyboard has more questions, before and after that one. Which parts suit me? How do these switches sound next to those? I have switches at home, do they fit? What tools do I need, and what do I do first? And if I do not dare: can somebody else do it?

## Decision

**The keyboard stays in sight.** `/builder` is one screen: the desk with the live keyboard on one side, and one step at a time on the other (kit, switches, keycaps, finish). On a phone the desk sticks to the top. The step is in the address like the parts are, so every step is a plain link that works before the scripts have loaded. Links to share leave it out.

**Checks say what they are based on.** `checks.ts` compares what a builder would: pins, spare switches, the keycaps that many sets lack (space bar, right Shift, the keys next to the space bar), stabilisers and light. Facts about a kit that the shop does not store are in `kit-facts.ts`, each with a source in [kit-facts.md](../kit-facts.md). A missing fact leads to a missing line or a warning, never to a guess.

**"I already have these" is a choice.** `switch=own` completes a build without selling anything for it, and the checks turn into a list of what those parts need to have.

**Advice tries everything.** `/find` asks five questions that need no knowledge of keyboards. `recommend.ts` then scores every combination that fits and is in stock. There are a few thousand, which takes about 30 ms in the browser. It shows three that share neither the kit nor the keycaps where that is possible, and says why it chose them. The first version had a button that picked at random. It is gone, because nobody buys a random keyboard.

**Assembly is a product.** It has a price, a stock (how many the shop can take on) and a place in the order like any other, so carts, payments, refunds and the admin area work without changes. It has its own kind, `service`, which the product lists leave out. The API refuses an order with more keyboards to build than kits, because the link and the cart are in the hands of the customer.

**The guide is written for one build.** `/builder/guide?…` counts the switches, describes their pins and mentions a screwdriver only when the stabilisers may need one. The keyboard next to the text shows how far it should be by now. Orders link to it, as long as the customer builds it.

**Saved builds stay on the device**, as a list of links in `localStorage`. The link is still the build, so there is nothing to migrate and no account to make. The comparison calculates prices and stock again each time.

## Trade-offs

- Saved builds do not follow the customer to another device. A shared link does.
- The rules for colours in `recommend.ts` are taste written as numbers: the case should come back somewhere on the keys. They were tuned by looking at the results.
- The times in the guide are estimates for somebody who does it for the first time, not measurements.
- A shop that hires someone to build keyboards has to keep the stock of the service up to date by hand.
