export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const weekday = d => new Date(d + 'T00:00:00Z').getUTCDay();
export const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && addDays(d, 0) === d;
export const hh = h => String(h % 24).padStart(2, '0') + ':00';

export function local(ms, cfg) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: cfg.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map(x => [x.type, x.value]));
  let date = `${p.year}-${p.month}-${p.day}`, min = +p.hour * 60 + +p.minute;
  if (min < (cfg.close - 24) * 60) { date = addDays(date, -1); min += 1440; }
  return { date, min };
}
