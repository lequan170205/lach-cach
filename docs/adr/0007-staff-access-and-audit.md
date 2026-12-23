# 7. Staff sessions, permissions and the audit log

## Context

The admin area can change prices, cancel orders and record refunds. The shop has to know who is acting, shut out someone who no longer works there at once, and be able to look up who did what.

## Decision

**Sessions live in the database, not in a JWT.** The browser holds a random string for 12 hours, and the database stores only its SHA-256, so a leaked database lets nobody in. The role is read again on every request, so disabling an account works immediately. A JWT pays off when it saves a database read, and here every request reads the database anyway.

**The API alone decides who may do what.** Staff routes declare `@StaffOnly()` or `@AdminOnly()`, and one guard checks them. The interface only hides what the API would refuse.

**The token never reaches JavaScript in the browser.** The web server keeps it in an `httpOnly` cookie, sent only to paths under `/admin`, and attaches it to its calls to the API.

**There is no way in besides email and password.** The first version had a button that let visitors try the admin area. It is gone, because anyone could change prices and cancel orders with it. The sample accounts exist only when `DEMO_PASSWORD` is set, and the server configuration does not pass it on. The shop does not link to the admin area, and no other site can embed any page in a frame.

**Passwords are hashed with scrypt**, which comes with Node. An unknown email still runs the hash, so response times do not reveal which emails exist. Each email gets 10 attempts in 15 minutes. An attempt is recorded **before** the password is checked, so 100 attempts at once are still only 10.

**The audit log shares a transaction with the change.** No change without an entry, and no entry without a change. A PostgreSQL trigger refuses to update or delete entries, even if the code has a bug. The name of the person is copied into the entry, so a later rename does not alter history.

## Verification

Integration tests call every admin route without a session and as staff, send many wrong passwords at once, and try to change the log directly in the database. Removing the guard from one controller, letting staff record refunds, or counting attempts before recording the new one each turns a test red.

## Trade-offs

- **A route that forgets to declare a role is open to customers**, because most routes are for them. The test above is the safety net.
- **A stranger can lock an email for 15 minutes by typing wrong passwords.** Avoiding that needs a limit per IP address in front of the API.
- **There is no screen for managing staff** and no second factor yet. `pnpm staff` creates and disables accounts.
- **The trigger does not stop someone with full access to the database**, who can remove the trigger itself.
