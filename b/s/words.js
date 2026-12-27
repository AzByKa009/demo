import { addDays, hh, weekday } from './time.js';
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const rub = n => n.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₽';
export const many = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
export const dayName = (d, today) => d === today ? 'Сегодня' : d === addDays(today, 1) ? 'Завтра' : `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}, ${WD[weekday(d)]}`;
export const heatAt = (hour, m) => { const t = (hour * 60 - m + 1440) % 1440; return `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const STATUS = { came: 'Приехали', done: 'Рассчитались', noshow: 'Не приехали', canceled: 'Отменено', refused: 'Гость не приедет, час свободен', expired: 'Не оплатили' };


export const guestMark = b => b.going ? 'Гость подтвердил, едет' : b.reminded ? 'Гость не ответил на напоминание, позвоните' : b.guest_chat ? 'Напоминание придёт гостю в Телеграм' : 'Гость без Телеграма, позвоните';
export function bookingText(b, { cfg, today, words: pay }) {
  const extra = cfg.extras.filter(x => b.extras[x.id]).map(x => x.max > 1 ? `${x.name}: ${b.extras[x.id]}` : x.name).join(', ');
  return [STATUS[b.status] && `<b>${STATUS[b.status]}</b>`,
    `<b>${dayName(b.date, today().date)} ${hh(b.hour)}</b>, ${many(b.guests, 'гость', 'гостя', 'гостей')}, ${many(b.hours, 'час', 'часа', 'часов')}`,
    [pay && b.prepay && pay.card(b), b.status === 'live' && `${cfg.heatWord ?? 'топить'} к ${heatAt(b.hour, cfg.heatMinutes)}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()),
    extra, `${b.status === 'done' ? 'Получено' : b.prepay ? 'На месте' : 'К оплате'}: ${rub(b.total - b.prepay)}`, `${esc(b.name)}, ${esc(b.phone)}`, b.status === 'live' && guestMark(b),
    b.status === 'canceled' && pay && b.prepay > 0 && pay.back(b, cfg.testPay)].filter(Boolean).join('\n');
}
export function reportText(r, today, pay) {
  return [`<b>Отчёт: ${dayName(r.date, today).toLowerCase()}</b>`,
    r.bookings ? `Броней: ${r.bookings}, ${many(r.guests, 'гость', 'гостя', 'гостей')}, ${many(r.hours, 'час', 'часа', 'часов')}` : 'Броней не было',
    r.came && `Приехали: ${r.came}`, r.waiting && `Ждём: ${r.waiting}`, r.noshow && `Не приехали: ${r.noshow}`, r.canceled && `Отменили: ${r.canceled}`, r.closed && `Закрыто вами: ${many(r.closed, 'час', 'часа', 'часов')}`,
    pay && r.prepaid && pay.report(r), r.received && `Получено на месте: ${rub(r.received)}`, r.due && `Осталось получить на месте: ${rub(r.due)}`,
    r.bookings && `<b>Всего пришло: ${rub(r.prepaid + r.received)}</b>`].filter(Boolean).join('\n');
}
