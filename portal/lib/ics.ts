/** Builds and downloads a yearly calendar reminder. Runs entirely in the browser. */
const esc = (s: string) => s.replace(/[\r\n]+/g, ' ').replace(/([\\;,])/g, '\\$1');

export function buildReminder(title: string, date: string, daysBefore: number, url: string): string {
  const start = date.replace(/-/g, '');
  const end = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UniqueIdeas.in//Gift reminder//EN',
    'BEGIN:VEVENT', `UID:${Date.now()}-${start}@uniqueideas.in`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`, 'RRULE:FREQ=YEARLY',
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`Gift ideas: ${url}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Time to choose a gift: ${title}`)}`,
    `TRIGGER:-P${daysBefore}D`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

export function downloadReminder(ics: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'gift-reminder.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
