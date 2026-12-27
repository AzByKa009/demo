import { many, wd } from './lib.js';
import { rate } from './rate.js';
const dow = (date, h) => (wd(date) + Math.floor(h / 24)) % 7;
export const priceAt = (C, hall, date, h, guests) => rate(C.halls[hall], dow(date, h), h, guests);
export function total(C, { hall, date, hour, hours, guests, extras }) {
  const H = C.halls[hall], F = H.family, G = C.gift; let t = 0, note = '', gifts = 0;
  for (let h = hour; h < hour + hours; h++) { if (G && (h - hour + 1) % G.every === 0 && !(G.once && gifts) && !G.not.includes(dow(date, h))) gifts++; else t += priceAt(C, hall, date, h, guests).price; }
  if (gifts) note = `${many(gifts, 'час', 'часа', 'часов')} в подарок`;
  if (F && hours === F.hours && guests <= F.max && F.days.includes(wd(date)) && hour >= F.from && hour + hours <= F.to && F.price < t) { t = F.price; note = 'семейный тариф'; }
  if (H.included && H.extra) t += Math.max(0, guests - H.included) * H.extra * (H.extraPer === 'час' ? hours : 1);
  for (const x of C.extras) t += (x.price || 0) * (extras[x.id] || 0);
  return { total: t, prepay: 0, note };
}
