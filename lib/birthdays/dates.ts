/** Whose birthdays fall on a YYYY-MM-DD day: that month and day, plus 29 February on 28 February when the year has no 29th. */
export function birthdayDays(today: string): { month: number; day: number }[] {
  const [year, month, day] = today.split("-").map(Number);
  const days = [{ month, day }];
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  if (month === 2 && day === 28 && !leap) days.push({ month: 2, day: 29 });
  return days;
}

/** Whether a birthday is on the given day. */
export function isBirthday(month: number | null, day: number | null, today: string) {
  return month !== null && day !== null && birthdayDays(today).some((d) => d.month === month && d.day === day);
}
