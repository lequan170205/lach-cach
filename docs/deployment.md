# Putting the shop online

The web app runs on Vercel. The API and the database run with Docker on a machine of yours, which Vercel reaches through a tunnel such as Cloudflare Tunnel or Tailscale Funnel. [ADR 0010](adr/0010-deployment.md) explains why.

## 1. Backend

On the server, create the secrets and start everything. Create them only once, because the database keeps the password of the first start:

```bash
for name in API_KEY BANK_WEBHOOK_SECRET POSTGRES_PASSWORD; do
  echo "$name=$(openssl rand -hex 32)"
done > .env
docker compose -f compose.server.yaml up -d --build --wait
```

Then add the first admin. The password is random and shown only once:

```bash
docker compose -f compose.server.yaml exec api node dist/cli/staff.js add mai@example.com "Mai" admin
```

## 2. Tunnel

Point a fixed HTTPS address at `http://localhost:4000`. There, `/health` has to answer `{"status":"ok"}`, and `/products` has to answer 403.

## 3. Web

Import the repository into Vercel, choose `apps/web` as the root directory, add these variables and deploy:

| Variable   | Value                                 |
| ---------- | ------------------------------------- |
| `API_URL`  | The address of the tunnel             |
| `API_KEY`  | The same as in `.env` of the backend  |
| `SITE_URL` | Only needed with a domain of your own |

## Updates

Vercel deploys every commit on `main`. The backend goes first:

```bash
git pull
docker compose -f compose.server.yaml up -d --build --wait
```
