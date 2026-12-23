import {
  randomBytes,
  scrypt,
  type ScryptOptions,
  timingSafeEqual,
} from 'node:crypto';
import { PasswordHasher } from '../application/ports.js';

/** One of the settings OWASP recommends. Takes 32 MB and three passes. */
const COST = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 32;

/** The settings are stored with each hash, so they can be raised later. */
export class ScryptPasswordHasher extends PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await derive(password, salt, COST);
    const { N, r, p } = COST;
    return [N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
  }

  async matches(password: string, hash: string): Promise<boolean> {
    const [N, r, p, salt, key] = hash.split('$');
    if (!salt || !key) return false;
    const actual = await derive(password, Buffer.from(salt, 'base64'), {
      N: Number(N),
      r: Number(r),
      p: Number(p),
    });
    return timingSafeEqual(actual, Buffer.from(key, 'base64'));
  }
}

function derive(
  password: string,
  salt: Buffer,
  cost: ScryptOptions & typeof COST,
): Promise<Buffer> {
  // Node refuses to use more than 32 MB unless told otherwise.
  const maxmem = 256 * cost.N * cost.r;
  return new Promise((resolve, reject) => {
    // The same characters can be typed as different code points.
    scrypt(
      password.normalize('NFKC'),
      salt,
      KEY_LENGTH,
      { ...cost, maxmem },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}
