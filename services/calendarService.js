function toCalendarDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function buildCalendarMonth(monthValue, now = new Date()) {
  const match = typeof monthValue === 'string' ? /^(\d{4})-(\d{2})$/.exec(monthValue) : null;
  const requestedYear = match ? Number(match[1]) : NaN;
  const requestedMonth = match ? Number(match[2]) : NaN;
  const isValidMonth = requestedYear >= 1900
    && requestedYear <= 9998
    && requestedMonth >= 1
    && requestedMonth <= 12;
  const selectedDate = isValidMonth
    ? new Date(requestedYear, requestedMonth - 1, 1)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const monthStartOffset = (selectedDate.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((monthStartOffset + daysInMonth) / 7) * 7;
  const todayKey = toCalendarDateKey(now);
  const days = Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(year, month, index - monthStartOffset + 1);
    return {
      date: toCalendarDateKey(date),
      label: date.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      number: date.getDate(),
      inMonth: date.getMonth() === month,
      isToday: toCalendarDateKey(date) === todayKey,
    };
  });
  const previousDate = new Date(year, month - 1, 1);
  const nextDate = new Date(year, month + 1, 1);

  return {
    key: getMonthKey(selectedDate),
    label: selectedDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    currentMonth: getMonthKey(now),
    previousMonth: getMonthKey(previousDate),
    nextMonth: getMonthKey(nextDate),
    days,
  };
}

module.exports = {
  buildCalendarMonth,
  toCalendarDateKey,
};
