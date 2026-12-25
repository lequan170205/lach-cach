# Putting the shop online

The web app runs on Vercel. The API and the database run with Docker on a machine of yours, which Vercel reaches through a tunnel such as Cloudflare Tunnel or Tailscale Funnel. [ADR 0010](adr/0010-deployment.md) explains why.

## 1. Backend

On the server, create the secrets and start everything. Create them only once, because the database keeps the password of the first start:

```bash
for name in API_KEY BANK_WEBHOOK_SECRET POSTGRES_PASSWORD; do
  echo "$name=$(openssl rand -hex 32)"
done > .env
docker compose -f compose.server.yaml up -d --wait
```

This runs the published image, which is built for ARM processors such as Apple's.

Then add the first admin. The password is random and shown only once:

```bash
docker compose -f compose.server.yaml exec api node dist/cli/staff.js add mai@example.com "Mai" admin
```

## 2. Tunnel

Point a fixed HTTPS address at `http://localhost:4000`. There, `/health` has to answer with `"status":"ok"`, and `/products` has to answer 403.

## 3. Web

Import the repository into Vercel, choose `apps/web` as the root directory, add these variables and deploy:

| Variable   | Value                                 |
| ---------- | ------------------------------------- |
| `API_URL`  | The address of the tunnel             |
| `API_KEY`  | The same as in `.env` of the backend  |
| `SITE_URL` | Only needed with a domain of your own |

## 4. A real bank account, if you like

Without this step, a simulated bank plays along and no real money moves. With it, buyers scan the QR code with their banking app, and [SePay](https://sepay.vn), which watches the account, tells the shop as soon as the money arrives. SePay is free for up to 50 incoming transfers a month.

The number and the holder of the account become public, and whatever strangers send has to be sent back by hand. The order page warns them that nothing is shipped.

1. Register at https://my.sepay.vn/register, choose the free plan and connect the account under **Ngân hàng**. At BIDV, KienlongBank, MSB and OCB, SePay sees only money sent to a virtual account (VA), so create one too.
2. On the server, enter the account. This restarts the API and shows the secret key for the next step:

   ```bash
   git pull && sh deploy/bank-account.sh
   ```

3. At SePay, add a webhook:

   | Field                                | Value                             |
   | ------------------------------------ | --------------------------------- |
   | URL                                  | `https://<tunnel>/bank-transfers` |
   | Event                                | Money in                          |
   | Retry when the server returns errors | On                                |
   | Authentication                       | HMAC-SHA256, with the secret key  |

4. Choose **Gửi thử** (send a test) in the menu of the webhook. Then place an order and transfer a small part of it: the order page shows within seconds what has arrived.

SePay reports everything that arrives on the account. The shop stores only what names an order code. To go back to the simulated bank, run `sh deploy/bank-account.sh off`.

## Updates

Every push to `main` that passes the tests releases itself:

1. GitHub tests the code and the image of the backend, then publishes the image.
2. The server notices it within a minute, runs the migrations and replaces the API. `docker compose -f compose.server.yaml logs updater` shows what it did.
3. The `deploy` job turns green once `/health` names the new version.

To make Vercel wait for the backend, open **Settings > Deployment Checks** of the project and add the GitHub check `deploy`.

Only a change to `compose.server.yaml` or `deploy/update.sh` itself has to be fetched by hand:

```bash
git pull
docker compose -f compose.server.yaml up -d --wait
```

[ADR 0012](adr/0012-continuous-deployment.md) explains why the server fetches its updates.
