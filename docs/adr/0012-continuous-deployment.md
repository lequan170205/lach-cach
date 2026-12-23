# 12. Continuous deployment to a machine at home

## Context

The web app was deployed on every push, but the backend had to be updated by hand, and before the web app (ADR 0010). That is easy to forget. The machine at home also runs things that have nothing to do with the shop, and the repository is public.

## Decision

**The server fetches new versions, GitHub does not push them.** A small `updater` container asks the image registry for a new version every minute. GitHub therefore holds no key to the machine at home, and the machine needs no way in.

**The image that was tested is the image that runs.** CI starts the backend from it with the configuration of the server. Once all tests have passed, the same image gets the tag `latest`, without being built again.

**Migrations run before anything is replaced.** If one fails, the old version keeps running, and the updater tries again a minute later.

**The release is green only when the server really runs it.** `/health` names the commit, and the `deploy` job waits for it. Vercel can wait for that job before it shows the new web app, which keeps the backend first.

**A version is the last commit that changed the backend.** After a change to the web app or to these documents alone, the server keeps running what it has.

## Verification

Rehearsed with a local registry: a new version replaced the old one by itself, a broken migration left the old version answering every request, an API that was stopped on purpose stayed stopped, and the database never restarted.

## Considered

- **A GitHub runner on the machine at home:** on a public repository, a pull request from a stranger could run its code there.
- **SSH from GitHub:** works through the tunnel, but a key to the whole machine would be stored somewhere else.
- **Watchtower:** replaces containers, but does not run migrations first.

## Trade-offs

- The updater can control Docker on its machine. Whoever can push to `main` can therefore run code there.
- The API is away for a few seconds while it is replaced.
- An API that passes its migrations but does not start stays down until the next version. CI starts the same image first to make that unlikely.
- A change to `compose.server.yaml` or `deploy/update.sh` itself still has to be fetched by hand.
