# Lach Cach

[![CI](https://github.com/lequan170205/lach-cach/actions/workflows/ci.yml/badge.svg)](https://github.com/lequan170205/lach-cach/actions/workflows/ci.yml)

An online shop for mechanical keyboards, where you put together your own keyboard and type on it before you buy.

**[Visit the shop: lach-cach.vercel.app](https://lach-cach.vercel.app)**

[![The home page: a keyboard that types along, with its parts and price](docs/images/home.webp)](https://lach-cach.vercel.app)

A personal full-stack project in TypeScript: Next.js, NestJS and PostgreSQL. The 30 kits, 38 switches and 26 keycap sets are real products, and every combination that fits can be heard, played from recordings of real keyboards. The shop itself is not: it has no connection to the brands, nothing is shipped, and payments go to the sandbox of VNPay or to a simulated bank, so no real money can move.

## A look around

|                                                                                                                                                                                                                                                  |                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [![The keyboard builder](docs/images/builder.webp)](https://lach-cach.vercel.app/builder)<br>**Keyboard Builder.** Choose, listen, type, look inside. It checks what fits, takes parts you own, and ends with a guide for exactly this keyboard. | [![The product list](docs/images/products.webp)](https://lach-cach.vercel.app/products)<br>**Catalog.** Search, filters and sorting. Every picture is taken from a 3D model in the real size of the product. |
| ![An order waiting for a bank transfer](docs/images/payment.webp)<br>**Payment.** Scan a VietQR code, and the order confirms itself when the money arrives.                                                                                      | ![The admin overview](docs/images/admin.webp)<br>**Admin area.** Orders, stock, products, refunds, revenue, customer messages and an audit log.                                                              |

## Engineering highlights

- **The last item is sold exactly once.** When 100 people order it at the same moment, one succeeds and 99 are told that it is gone. [Test](apps/api/test/ordering.integration-spec.ts) · [Why it works](docs/adr/0004-never-oversell.md)
- **Payments survive an unreliable bank.** Late, partial, excess and repeated transfers all end in the right state. A transfer reported 20 times at once counts once. [Test](apps/api/test/payment.integration-spec.ts) · [Decision](docs/adr/0006-bank-transfer-payments.md)
- **Pays at VNPay**, the payment gateway that most shops in Vietnam use. The result arrives twice, in a call from VNPay and with the returning buyer. Either is enough, both are signed, and together they count once. The signatures are checked against an independent library. [Code](apps/api/src/modules/payment/infrastructure/signed-vnpay-gateway.ts) · [Test](apps/api/test/vnpay.integration-spec.ts) · [Decision](docs/adr/0020-paying-at-vnpay.md)
- **Pressing "Place order" twice makes one order**, even if the first answer got lost on the way. [Test](apps/web/e2e/purchase.e2e.ts) · [Decision](docs/adr/0005-cart-in-a-cookie.md)
- **Clean Architecture that CI enforces.** The domain knows nothing about NestJS or the database, and an import in the wrong direction fails the build. [Rules](apps/api/.dependency-cruiser.cjs) · [Decision](docs/adr/0001-modular-monolith.md)
- **The builder finds the cheapest boxes of switches** with dynamic programming, limited by what is in stock, and is checked against brute force. [Code](apps/web/src/features/builder/boxes.ts) · [Decision](docs/adr/0009-keyboard-builder.md)
- **Advice instead of filters.** Five questions, then every combination that fits and is in stock is scored in the browser in about 30 ms, and three different keyboards come back with their reasons. [Try it](https://lach-cach.vercel.app/find) · [Code](apps/web/src/features/builder/recommend.ts) · [Decision](docs/adr/0015-builder-for-real-use.md)
- **Turn every keyboard around before you build it.** 30 real kits are modelled in code, in millimetres, with their own layouts, knobs and stabilisers. The same model runs live in the browser and goes to Blender for the product pictures, so both always match. [Try it](https://lach-cach.vercel.app/builder) · [Code](apps/web/src/features/model) · [Decision](docs/adr/0014-real-kits.md)
- **You hear the keyboard before you build it.** Every key plays a real keyboard that is built like the chosen kit together with a real switch, both from openly licensed recordings that a script cuts and measures. [Listen](https://lach-cach.vercel.app/products/leobog-reaper) · [Code](apps/web/src/features/sound/key-sound.ts) · [Decision](docs/adr/0013-real-products-and-sounds.md)
- **Every detail changes the sound.** Plate, foam, tape, lube, stabilisers, the plastics of a switch, and the shape, thickness and material of the keycaps each add up to a curve that shapes the recordings live. It works for products added later too, and the page says which part of it is an estimate. [Try it](https://lach-cach.vercel.app/builder?kit=NEO65-NAVY&switch=HOLYPANDA-35&keycap=MITO-CANVAS&step=sound) · [Code](apps/web/src/features/sound/tone.ts) · [Decision](docs/adr/0016-every-detail-is-heard.md)
- **Calibrated with 148 recordings.** One recording is as much a room as a keyboard. So the sounds are corrected with measurements of 6,084 key presses by about 50 people, and CI checks that this comes closer to recordings it has not heard: 5.2 dB instead of 6.6. [Code](apps/web/scripts/calibration.mjs) · [Test](apps/web/scripts/calibration.spec.ts) · [Decision](docs/adr/0018-calibrated-with-recordings.md)
- **Plates and mounts are calculated, not guessed.** Nobody has published recordings that differ only in the plate. So the browser works out how a sheet of brass or polycarbonate in the size of the kit bends on screws, gaskets or springs, in about 2 ms. What is assumed is written down, and so is what it cannot tell. [Code](apps/web/src/features/sound/vibration.ts) · [Test](apps/web/src/features/sound/vibration.spec.ts) · [Decision](docs/adr/0019-calculated-plates.md)
- **Eleven ways to mount a plate**, from an integrated plate to coil springs, each with a cross-section that moves and a sound to compare. Kits that come with the parts for a second mount can be switched in the builder, and the checks and the building guide change with it. [Try it](https://lach-cach.vercel.app/mounts) · [Code](apps/web/src/features/mounts) · [Decision](docs/adr/0017-eleven-mounts.md)
- **Two admins cannot overwrite each other**, and stock counts stay right while customers keep buying. [Test](apps/api/test/admin.integration-spec.ts) · [Decision](docs/adr/0008-concurrent-editing.md)
- **Every admin action is on record**, in the same transaction as the change. The database itself refuses to edit the log. [Decision](docs/adr/0007-staff-access-and-audit.md)
- **The API is closed by default.** A test walks through every route without the key and expects a 403. [Test](apps/api/test/api-key.integration-spec.ts) · [Decision](docs/adr/0010-deployment.md)
- **Every push releases itself.** The backend image that passed the tests goes to the server, which fetches it without giving GitHub a way in. A failed migration leaves the old version running. [Workflow](.github/workflows/ci.yml) · [Decision](docs/adr/0012-continuous-deployment.md)
- **The shop works before its scripts load.** Links and forms are real ones, down to the checkout. [Test](apps/web/e2e/purchase.e2e.ts)

## Architecture

```mermaid
flowchart LR
  visitor([Visitor]) --> web
  subgraph vercel [Vercel]
    web[Next.js]
  end
  subgraph home [Mac at home, Docker]
    api[NestJS API] --> db[(PostgreSQL)]
  end
  web -- "HTTPS tunnel + API key" --> api
  bank([Bank]) -- "signed webhook" --> api
  vnpay([VNPay]) -- "signed report" --> api
```

The API is one application made of business modules. Each has the same four layers, and dependencies only point inwards:

```mermaid
flowchart LR
  presentation[presentation<br>controllers] --> application[application<br>use cases, ports]
  infrastructure[infrastructure<br>Drizzle, PostgreSQL] --> application
  application --> domain[domain<br>business rules]
```

```
apps/
  api/                 NestJS, Drizzle, PostgreSQL
    src/modules/
      catalog/         Products and variants
      inventory/       Stock
      ordering/        From quote to delivery, refunds and revenue
      payment/         VietQR codes, bank webhook, simulated bank, VNPay
      identity/        Staff accounts, sessions and permissions
      audit/           Who did what
      support/         Messages from customers
  web/                 Next.js
    src/features/      API calls, server actions and components of each area
    e2e/               Browser tests
packages/
  contracts/           Zod schemas shared by API and web
deploy/                How the server updates itself
docs/adr/              Why things are the way they are
```

`@shop/contracts` is the single source for the shape of data over HTTP. The API validates requests with it, and the web app validates responses with the same schemas.

The reasons behind the larger choices, with their trade-offs, are in [20 short decision records](docs/adr). The look of the shop is described in [DESIGN.md](DESIGN.md).

## Run it

You only need Docker. This builds and starts the whole shop with sample data at http://localhost:3000:

```bash
docker compose up
```

The admin area is at http://localhost:3000/admin. The sample data has about 600 orders from the last 180 days and two accounts, `admin@lachcach.example` and `staff@lachcach.example`, both with the password `keyboard-demo`. They exist only on your machine, not in the live shop.

|                                   | Staff | Admin |
| --------------------------------- | :---: | :---: |
| Ship, take back and cancel orders |   ✓   |   ✓   |
| See and adjust stock              |   ✓   |   ✓   |
| Answer messages from customers    |   ✓   |   ✓   |
| Record refunds                    |       |   ✓   |
| Add and edit products and prices  |       |   ✓   |
| See revenue and the audit log     |       |   ✓   |

Until a real bank account is configured, the order page offers a **simulated bank** for trying a full payment, half a payment, or one that is reported three times. The QR code then uses a bank that does not exist, so nobody can send real money by accident.

## Develop

You need Node 22 or later, pnpm 10 and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d --wait postgres
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| Command                 | Checks                                            |
| ----------------------- | ------------------------------------------------- |
| `pnpm test`             | Business rules and other pure code                |
| `pnpm test:integration` | The API with a real PostgreSQL                    |
| `pnpm test:e2e`         | The whole shop in a browser, on desktop and phone |
| `pnpm lint`             | Lint, and the direction of dependencies           |
| `pnpm typecheck`        | Types                                             |

Integration and browser tests overwrite data, so they need a database of their own. Its name has to end in `_test`:

```bash
docker compose exec postgres createdb -U shop shop_test
export TEST_DATABASE_URL=postgres://shop:shop@localhost:5432/shop_test
```

How to put the shop online is in [docs/deployment.md](docs/deployment.md).
