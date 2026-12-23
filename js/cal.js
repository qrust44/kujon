// Soubor pro kalendář: učení každý den ve stejný čas a zkouška s připomenutím den předem.
import { tr } from './i18n.js';
import { addDays, weekday, isOff } from './core.js';
const txt = t => String(t).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
// Řádek smí mít nejvýš 75 bajtů, pokračování začíná mezerou.
const fold = l => { const e = new TextEncoder(); let out = '', n = 0; for (const c of l) { const b = e.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
export function calendar(s, day, { time, mins, url, now = new Date(), what = tr('Zkouška') }) {
  const d = x => x.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), D = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const [h, m] = time.split(':').map(Number), late = now.getHours() * 60 + now.getMinutes() >= h * 60 + m, days = [0, 1, 2, 3, 4, 5, 6].filter(x => !s.off.includes(x));
  let from = late ? addDays(day, 1) : day; while (days.length && !days.includes(weekday(from))) from = addDays(from, 1);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hrot//Kujon//CS', 'CALSCALE:GREGORIAN'], hm = String(h).padStart(2, '0') + String(m).padStart(2, '0') + '00';
  const ev = (id, sum, body, alarm) => L.push('BEGIN:VEVENT', `UID:${id}-${s.id}@kujon.hrot.org`, `DTSTAMP:${stamp}`, `SUMMARY:${txt(sum)}`, ...body, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${txt(sum)}`, `TRIGGER:${alarm}`, 'END:VALARM', 'END:VEVENT');
  if (days.length && from < s.exam) ev('uceni', tr('Učení: {0}', s.name), [`DTSTART:${d(from)}T${hm}`, `DURATION:PT${mins}M`, `RRULE:FREQ=WEEKLY;BYDAY=${days.map(x => D[x]).join(',')};UNTIL=${d(addDays(s.exam, -1))}T235959`, `DESCRIPTION:${txt(`${tr('Co je dnes na řadě, ukáže Kujon:')} ` + url)}`, `URL:${url}`], 'PT0M');
  // Volné dny těsně před zkouškou plán nevynechává, tak ani kalendář.
  for (let x = addDays(s.exam, -3); x < s.exam; x = addDays(x, 1)) if (x >= from && !days.includes(weekday(x)) && !isOff(s, x)) ev('konec' + d(x), tr('Učení: {0}', s.name), [`DTSTART:${d(x)}T${hm}`, `DURATION:PT${mins}M`], 'PT0M');
  ev('zkouska', `${what}: ${s.name}`, [`DTSTART;VALUE=DATE:${d(s.exam)}`, `DTEND;VALUE=DATE:${d(addDays(s.exam, 1))}`, 'TRANSP:TRANSPARENT'], '-PT6H');
  L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
}
