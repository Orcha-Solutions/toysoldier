/**
 * Returns true if the product's arrival_date is within the last 1 month.
 */
export function isNewArrival(
  arrivalDate: string | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  if (!arrivalDate) return false;
  const parsed = new Date(arrivalDate);
  if (Number.isNaN(parsed.getTime())) return false;

  const oneMonthAgo = new Date(referenceDate);
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  oneMonthAgo.setHours(0, 0, 0, 0);

  return parsed.getTime() >= oneMonthAgo.getTime();
}

export function toDateInputValue(val: string | null | undefined): string {
  if (!val) return new Date().toISOString().slice(0, 10);
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}
