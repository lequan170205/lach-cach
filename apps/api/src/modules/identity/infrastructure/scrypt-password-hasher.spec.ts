import { ScryptPasswordHasher } from './scrypt-password-hasher.js';

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher();

  it('recognises the password and nothing else', async () => {
    const hash = await hasher.hash('mật khẩu của tôi');

    expect(await hasher.matches('mật khẩu của tôi', hash)).toBe(true);
    expect(await hasher.matches('mat khau cua toi', hash)).toBe(false);
    expect(await hasher.matches('', hash)).toBe(false);
  });

  it('accepts accents typed as separate code points', async () => {
    const hash = await hasher.hash('mật khẩu'.normalize('NFC'));
    expect(await hasher.matches('mật khẩu'.normalize('NFD'), hash)).toBe(true);
  });

  it('gives the same password a different hash each time', async () => {
    expect(await hasher.hash('same')).not.toBe(await hasher.hash('same'));
  });
});
