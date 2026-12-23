const vnd = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export const formatVnd = (amount: number) => vnd.format(amount);

const dateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'long',
  timeStyle: 'short',
  // The server may run in any time zone; the shop is in Vietnam.
  timeZone: 'Asia/Ho_Chi_Minh',
});

const time = new Intl.DateTimeFormat('vi-VN', {
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export const formatTime = (iso: string) => time.format(new Date(iso));

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

const shortDateTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
});

/** For lists, where the year goes without saying. */
export const formatShortDateTime = (iso: string) =>
  // This one format has dashes where every other date has slashes.
  shortDateTime.format(new Date(iso)).replace('-', '/');
