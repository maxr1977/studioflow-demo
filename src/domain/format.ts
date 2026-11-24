const dateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});
const moneyFormatter = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
});
export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}
export function formatMoney(cents: number) {
  return moneyFormatter.format(cents / 100);
}
export function dateInputValue(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Europe/Berlin',
  }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
// Deadlines mean end of the selected calendar day in Berlin; noon yields the
// end-of-day offset even on German daylight-saving transition dates.
export function deadlineFromDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const noon = new Date(`${value}T12:00:00.000Z`);
  if (
    !Number.isFinite(noon.getTime()) ||
    noon.toISOString().slice(0, 10) !== value
  )
    return null;
  const year = noon.getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  const berlinHour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Europe/Berlin',
    }).format(noon),
  );
  return new Date(
    Date.UTC(year, noon.getUTCMonth(), noon.getUTCDate() + 1) -
      (berlinHour - 12) * 3_600_000 -
      1,
  ).toISOString();
}
