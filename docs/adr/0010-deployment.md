# 10. Deployment

## Context

The shop has to stay online for months without costing money. There is a Mac at home that runs around the clock. Free database plans all have awkward limits: they pause when idle, or limit hours or storage. People who read the code should also be able to run the whole shop on their own machine without any account.

## Decision

**The web app runs on Vercel, the API and the database on the machine at home.** Visitors get a fixed address behind a CDN. The data and the part that runs all the time are on our own machine, free of the limits of any free plan.

**A tunnel is the only way to the machine at home.** The machine connects outwards, so the router opens no port. The API listens only on `127.0.0.1`, and the database publishes no port at all.

**The API answers only our own web server.** It used to be on a private network and did not have to protect itself. Now anyone who knows the address can call it, so every request needs the `API_KEY`. Browsers never see the key, because every call to the API comes from the Next.js server. New routes are closed by default. The two exceptions have to say so: `/health`, and `/bank-transfers`, which asks for the signature of the bank (ADR 0006). The key only proves "this is the web server". Staff still have to log in (ADR 0007).

**There are no background jobs.** Expired orders are handled right before a request is answered, at most once every 5 seconds. Without requests there is nobody to see outdated numbers.

**Migrations run once per update**, in a container of their own, before the new API starts.

## Verification

- A test walks through every route of the API without the key: all of them answer 403, except the two above. The E2E tests also run against a closed API.
- After a power cut (simulated by killing Docker), everything comes back within seconds with its data. After a restart of PostgreSQL alone, the API reconnects by itself.
- With 80 ms added to every round trip between web and API, pages still appear in 0.05 to 0.3 seconds.
- CI builds both images, runs the whole shop, then runs the backend alone with the server configuration.

## Trade-offs

- **If the machine at home is off or offline, the shop is down.** Visitors see an error page after 10 seconds at most.
- **The two halves are updated separately.** Vercel deploys every new commit, the backend is updated by hand. The API may therefore only gain things and never change or drop what the running web app still uses, and the backend goes first.
- **A price on a page can be up to a minute old** after an admin changes it, because each Vercel machine has its own cache. Nobody pays an old price: the API computes it again and says so if the total has changed.
- **About every 5 seconds, one request waits for a short extra transaction** that looks for expired orders.
- **The database has no backup yet.**
