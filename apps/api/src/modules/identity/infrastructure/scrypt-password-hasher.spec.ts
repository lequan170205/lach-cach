import { ScryptPasswordHasher } from './scrypt-password-hasher.js';

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher();

  it('recognises the password and nothing else', async () => {
    const hash = await hasher.hash('my own password');

    expect(await hasher.matches('my own password', hash)).toBe(true);
    expect(await hasher.matches('my own passwort', hash)).toBe(false);
    expect(await hasher.matches('', hash)).toBe(false);
  });

  it('accepts accents typed as separate code points', async () => {
    const hash = await hasher.hash('pâté'.normalize('NFC'));
    expect(await hasher.matches('pâté'.normalize('NFD'), hash)).toBe(true);
  });

  it('gives the same password a different hash each time', async () => {
    expect(await hasher.hash('same')).not.toBe(await hasher.hash('same'));
  });
});
