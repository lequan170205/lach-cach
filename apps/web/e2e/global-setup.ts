import { db } from './support';

/** Orders of earlier runs would count towards the limits of the shop. */
export default async function globalSetup() {
  await db.query(
    `update orders set placed_at = placed_at - interval '1 day'
     where placed_at > now() - interval '1 day'`,
  );
}
