const vnd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'VND',
});

export const formatVnd = (amount: number) => vnd.format(amount);

const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeStyle: 'short',
  // The server may run in any time zone; the shop is in Vietnam.
  timeZone: 'Asia/Ho_Chi_Minh',
});

const time = new Intl.DateTimeFormat('en-GB', {
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export const formatTime = (iso: string) => time.format(new Date(iso));

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

const shortDateTime = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});

/** For lists, where the year goes without saying. */
export const formatShortDateTime = (iso: string) =>
  shortDateTime.format(new Date(iso));

const number = new Intl.NumberFormat('en-US');

/** For example "1 order" and "1,204 orders". */
export const formatCount = (
  count: number,
  one: string,
  many = `${one}s`,
): string => `${number.format(count)} ${count === 1 ? one : many}`;
