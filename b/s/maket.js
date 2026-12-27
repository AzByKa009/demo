import { $, hh, clock, rub, many, WD, wd, dayName, up, el } from './lib.js';
import { addDays, local } from './time.js';
import { bookingText, reportText, dayName as DayName } from './words.js';
import { priceAt, total } from './schet.js';
const C = JSON.parse($('#data').textContent), KEY = 'maket:' + C.slug, today0 = () => local(Date.now(), { tz: C.tz, close: C.close });
const abs = (d, h) => Date.parse(d + 'T00:00:00Z') / 36e5 + h, GUEST = { name: 'Иван', phone: '+7 900 000-00-00' };
let mem = null;
const load = () => { try { mem = JSON.parse(localStorage.getItem(KEY)) || mem; } catch {} return mem ??= { n: 1, b: [], closed: [], changed: {} }; };
const save = s => { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const rnd = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296; };
const NAMES = ['Андрей', 'Марина', 'Сергей', 'Ольга', 'Павел'];
function seeds(hall, date) {
  if (C.one && hall) return [];
  const H = C.halls[hall], r = rnd(C.slug + hall + date), out = [], min = Math.max(2, H.minHours), eve = Math.max(C.open, Math.min(C.close - Math.max(3, min), 20 + Math.floor(r() * 2))); let h = C.round ? 8 : C.open + Math.floor(r() * 2);
  const last = C.round ? 24 : C.close, weekend = [5, 6].includes(wd(date));
  for (let k = 0; h + min <= last && k < 5; k++) {
    const n = Math.min(last - h, min + Math.floor(r() * 2)); if (h < eve + Math.max(3, min) && h + n > eve) { h = eve + Math.max(3, min); continue; }
    const hours = Math.max(min, n), top = H.max || H.included || 6, guests = Math.min(top, 2 + Math.floor(r() * (top - 1)));
    out.push({ id: `s${hall}:${date}:${h}`, hall, date, hour: h, hours, guests, extras: {}, name: NAMES[Math.floor(r() * 5)], phone: '+7 900 000-00-0' + (k + 1), status: 'live', ...sum({ hall, date, hour: h, hours, guests, extras: {} }) });
    h += hours + (r() < (weekend ? .35 : .7) ? min + Math.floor(r() * 2) : 0);
  }
  return out;
}
const rateAt = (hall, date, h, guests) => priceAt(C, hall, date, h, guests), sum = b => total(C, b);
const seedCache = {};
const all = hall => { const s = load(), t = today0().date; return [...Array.from({ length: C.days + 2 }, (_, i) => addDays(t, i - 1)).flatMap(d => (seedCache[hall + d] ??= seeds(hall, d)).map(b => ({ ...b, ...s.changed[b.id] }))), ...s.b.filter(b => b.hall === hall)]; };
const holds = b => ['live', 'came', 'done', 'noshow'].includes(b.status);
const find = id => load().b.find(b => b.id === id) || C.halls.flatMap((_, i) => all(i)).find(b => b.id === id);
const put = (id, d) => { const s = load(), b = s.b.find(b => b.id === id); if (b) Object.assign(b, d); else s.changed[id] = { ...s.changed[id], ...d }; save(s); };
const same = hall => C.one ? C.halls.map((_, i) => i) : [hall];
function busy(hall, skip) { const m = new Map(), S = same(hall); for (const a of load().closed) if (S.includes(a[0])) m.set(a[1], null); for (const b of S.flatMap(all)) if (holds(b) && b.id !== skip) for (let i = 0; i < b.hours; i++) m.set(abs(b.date, b.hour + i), b); return m; }
function dayOf(hall, date, skip) {
  const t = today0(), m = busy(hall, skip), H = C.halls[hall], hours = {}, starts = {}, past = h => date < t.date || (date === t.date && h * 60 < t.min + 60);
  for (let h = C.open; h < C.close; h++) { hours[h] = m.has(abs(date, h)) ? 'b' : past(h) ? 'p' : 'f'; if (past(h)) continue; const end = C.round ? h + 24 : C.close; let n = 0; while (n < 8 && h + n < end && !m.has(abs(date, h + n))) n++; if (n >= H.minHours) starts[h] = n; }
  return { date, hours, starts, windows: Object.keys(starts).map(Number).filter(h => !starts[h - 1]) };
}

let hall = 0, S, day, hour = null, touched = false, hours = 0, guests = 0, extras = {}, ownDay = null, current = null, last = null;
const first = d => d.windows.find(h => h >= 17) ?? d.windows[0], near = () => S.find(d => d.windows.length), D = d => S.find(x => x.date === d), H = () => C.halls[hall];
const near2 = d => { const i = Math.max(0, d.windows.indexOf(first(d)) - 1); return d.windows.slice(i, i + 2); };
const T = () => today0().date, ok = () => hour !== null && D(day)?.starts[hour];
const goText = () => !ok() ? 'Посмотреть дни' : day === T() ? `Занять ${hh(hour)}` : `Занять ${dayName(day, T())} в ${hh(hour)}`;
const press = (b, v) => (b.setAttribute('aria-pressed', !!v), b), each = (s, f) => document.querySelectorAll(s).forEach(f);

function paint() {
  const t = T(); S = Array.from({ length: C.days }, (_, i) => dayOf(hall, addDays(t, i)));
  if (!D(day)) { day = near()?.date ?? t; hour = null; }
  if (!touched || !ok()) { const d = !touched && near() || D(day); day = d.date; hour = first(d) ?? null; }
  const h = near() ?? S[0], shown = h.date === day ? hour : null, R = rateAt(hall, day, hour ?? C.open);
  $('#rate').textContent = (R.plus ? 'от ' : '') + rub(R.price); $('#upto').textContent = 'за час' + (R.guestsTo ? `, до ${many(R.guestsTo, 'гостя', 'гостей', 'гостей')}` : H().included ? `, ${H().max > H().included ? 'в цене ' : ''}до ${many(H().included, 'гостя', 'гостей', 'гостей')}` : H().max ? `, до ${many(H().max, 'гостя', 'гостей', 'гостей')}` : '');
  $('#free').replaceChildren(el('span', { textContent: h.windows.length ? `${up(dayName(h.date, t))} свободно:` : 'Ближайшие дни заняты' }), ...near2(h).map(x => press(el('button', { type: 'button', textContent: hh(x), onclick: () => pick(h.date, x) }), x === shown)));
  $('#logs').replaceChildren(...Object.entries(h.hours).map(([x, s]) => el('i', { className: s + (shown !== null && +x >= shown && +x < shown + Math.max(1, H().minHours) ? ' on' : ''), textContent: x % 24 }))); $('#logs').classList.toggle('long', C.close - C.open > 17);
  each('.go.book', b => { b.textContent = goText(); }); $('#go3').textContent = ok() ? 'Занять' : 'Дни';
  $('#bar-t').replaceChildren(ok() ? el('b', { textContent: `${up(dayName(day, t))}, ${hh(hour)}` }) : 'Выберите день', el('span', { textContent: H().name || rub(R.price) + ' за час' }));
  each('[data-hall]', b => press(b, +b.dataset.hall === hall));
  const keep = $('#days').scrollLeft;
  $('#days').replaceChildren(...S.map(d => press(el('button', { type: 'button', className: d.windows.length ? '' : 'full', onclick: () => { touched = true; day = d.date; hour = first(d) ?? null; paint(); } }, el('small', { textContent: d.date === t ? 'сегодня' : WD[wd(d.date)] }), el('b', { textContent: +d.date.slice(8) }), el('span', { textContent: d.windows.length ? many(Object.values(d.hours).filter(x => x === 'f').length, 'час', 'часа', 'часов') : 'занято' })), d.date === day)));
  $('#days').scrollLeft = keep; const d = D(day);
  $('#hours').replaceChildren(...Object.entries(d.hours).filter(([, s]) => s !== 'p').map(([x, s]) => { x = +x; const can = d.starts[x]; return press(el('button', { type: 'button', className: s === 'b' ? 'busy' : can ? '' : 'tail', disabled: !can, onclick: () => pick(day, x) }, el('b', { textContent: hh(x) }), el('small', { textContent: s === 'b' ? 'занято' : can ? rub(rateAt(hall, day, x).price) : 'впритык' })), x === hour); }));
  $('#hint').textContent = !Object.keys(d.starts).length ? 'На этот день свободного времени нет, посмотрите соседний.' : C.minKnown && H().minHours > 1 ? `Самое короткое время: ${many(H().minHours, 'час', 'часа', 'часов')}.` : 'Занятые часы стоят для примера.';
  const at = hour ?? 19, len = Math.max(2, H().minHours) * 60; if ($('#way-when')) $('#way-when').textContent = `Если приедете ${hour === null ? '' : dayName(day, t) + ' '}к ${hh(at)}`;
  const W = document.querySelectorAll('.ch time'); W.forEach((e, i) => { e.textContent = clock(at * 60 + Math.round(len * i / W.length / 15) * 15); });
  owner(); if ($('#book').open && !current) form();
}
function pick(d, x) { touched = true; day = d; hour = x; paint(); }
each('[data-hall]', b => b.onclick = () => { hall = +b.dataset.hall; hours = 0; extras = {}; guests = 0; if (!touched) hour = null; paint(); if (b.dataset.go) $('#when').scrollIntoView(); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function step(label, val, set) { const o = el('output', { textContent: val }), mk = (t, n, l) => { const b = el('button', { type: 'button', textContent: t, onclick: () => { set(n); form(); } }); b.setAttribute('aria-label', `${l}: ${label}`); return b; }; return el('div', { className: 'step' }, mk('−', -1, 'Меньше'), o, mk('+', 1, 'Больше')); }
const mock = () => el('p', { className: 'test', textContent: C.mark });
function form() {
  const max = D(day).starts[hour] || H().minHours, top = H().max || H().included || 20; hours = clamp(hours || Math.max(2, H().minHours), H().minHours, max); guests = clamp(guests || Math.min(4, H().included || 4), 1, top);
  const s = sum({ hall, date: day, hour, hours, guests, extras }), opts = Array.from({ length: max - H().minHours + 1 }, (_, i) => i + H().minHours).slice(0, 6), plus = rateAt(hall, day, hour).plus || !H().extraPer && H().extra && guests > H().included;
  $('#book-h').textContent = `${up(dayName(day, T()))}, ${hh(hour)}`;
  $('#book-in').replaceChildren(mock(), ...(H().name ? [el('p', { className: 'where', textContent: H().name })] : []), el('fieldset', {}, el('legend', { textContent: 'На сколько' }), el('div', { className: 'seg' }, ...opts.map(n => press(el('button', { type: 'button', onclick: () => { hours = n; form(); } }, el('b', { textContent: many(n, 'час', 'часа', 'часов') }), el('small', { textContent: `до ${hh(hour + n)}` })), n === hours)))),
    el('div', { className: 'line' }, el('span', {}, el('b', { textContent: 'Гостей' }), ...(H().included && H().extra ? [el('small', { textContent: `до ${H().included} входит в цену, дальше ${rub(H().extra)} за человека${H().extraPer === 'час' ? ' в час' : ''}` })] : H().max ? [el('small', { textContent: H().prices.some(p => p.guestsTo) ? H().prices.map(p => `до ${p.guestsTo}: ${rub(p.price)}`).join(', ') + ' за час' : `помещается до ${H().max}` })] : [])), step('гостей', guests, n => { guests = clamp(guests + n, 1, top); })),
    ...C.extras.filter(x => x.price != null).map(x => { const info = el('span', {}, el('b', { textContent: x.name }), el('small', { textContent: [(x.plus ? 'от ' : '') + rub(x.price), x.note].filter(Boolean).join(', ') })); if (x.max > 1) return el('div', { className: 'line' }, info, step(x.name, extras[x.id] || 0, n => { extras[x.id] = clamp((extras[x.id] || 0) + n, 0, x.max); })); const i = el('input', { type: 'checkbox', className: 'sw', checked: !!extras[x.id], onchange: e => { extras[x.id] = +e.target.checked; form(); } }); return el('label', { className: 'line' }, info, i); }),
    el('div', { className: 'line' }, el('span', {}, el('b', { textContent: `${GUEST.name}, ${GUEST.phone}` }), el('small', { textContent: 'Гость для примера, свои данные вводить не нужно' }))));
  $('#sum').replaceChildren(el('b', { textContent: (plus ? 'от ' : '') + rub(s.total) }), el('span', { textContent: [s.note, 'оплата на месте', C.promoAside && 'акцию учтёт хозяин'].filter(Boolean).join(', ') })); $('#send').textContent = `Занять ${hh(hour)}`;
}
const line = b => [H().name, many(b.guests, 'гость', 'гостя', 'гостей'), many(b.hours, 'час', 'часа', 'часов')].filter(Boolean).join(', ');
const plain = t => t.replace(/<[^>]+>/g, '');
const W = { cfg: { extras: C.extras.map(x => ({ ...x })), heatMinutes: 0, heatWord: C.heatWord }, today: today0 };
const text = b => (C.halls.length > 1 && C.halls[b.hall].name ? C.halls[b.hall].name + '\n' : '') + plain(bookingText(b, W));
function done() {
  const b = find(current), say = (t, ...k) => el('div', { className: 'say' }, el('blockquote', { textContent: t }), ...k), key = (t, d) => el('button', { type: 'button', textContent: t, onclick: () => { put(b.id, d); done(); paint(); } });
  const gone = b.status === 'refused'; $('#book-h').textContent = gone ? 'Час свободен' : C.yours; $('#send').textContent = 'Кнопки хозяина'; $('#sum').replaceChildren();
  const near = [el('h3', { textContent: 'Перед визитом' })];
  if (!b.guest_chat) near.push(el('p', { textContent: 'Гость нажимает кнопку, и за 3 часа бот спросит, едет ли он. Кто не нажал, тому бот писать не может, у хозяина будет отметка «позвоните».' }), el('div', { className: 'keys' }, key('Напомнить мне в Телеграме', { guest_chat: 1 })), el('p', { className: 'small', textContent: 'В макете Телеграм не откроется, ответ бота покажем здесь.' }));
  else if (gone) near.push(el('p', { textContent: `Гость нажал «Не приеду», и ${hh(b.hour)} снова можно занять на сайте. Хозяину пришло сообщение.` }));
  else near.push(el('p', { textContent: 'За 3 часа бот напишет гостю:' }), say(`${C.name}: ждём вас ${dayName(b.date, T())} в ${hh(b.hour)}. Едете?`, el('div', { className: 'keys' }, key('Еду', { going: true, reminded: true }), key('Не приеду', { status: 'refused' }), key('Гость молчит', { going: false, reminded: true }))),
    ...(b.going ? [el('p', { textContent: 'Гость едет, у хозяина в карточке отметка.' })] : b.reminded ? [el('p', { textContent: 'Час остаётся за гостем. Хозяин видит, что ответа нет, и решает сам.' })] : []));
  $('#book-in').replaceChildren(mock(), el('p', { className: 'lead', textContent: gone ? 'Гость предупредил, что не приедет' : `Ждём ${dayName(b.date, T())} в ${hh(b.hour)}` }), el('p', { textContent: `${line(b)}. На месте: ${(rateAt(b.hall, b.date, b.hour).plus ? 'от ' : '') + rub(b.total)}` }),
    el('section', { className: 'tg' }, el('h3', { textContent: 'Что видит хозяин' }), el('p', { textContent: 'Это сообщение сразу приходит ему в Телеграм:' }), say(text(b))), el('section', { className: 'near' }, ...near));
}
$('#form').onsubmit = e => {
  e.preventDefault(); if (current) { close(); return $('#own').scrollIntoView(); }
  paint(); if (!ok() || D(day).starts[hour] < hours) return; const s = load(), id = 'b' + s.n++;
  s.b.push({ id, hall, date: day, hour, hours, guests, extras: { ...extras }, ...GUEST, ...sum({ hall, date: day, hour, hours, guests, extras }), status: 'live', mine: 1 }); save(s); current = last = id; ownDay = day; done(); paint(); $('.book-body').scrollTop = 0;
};
function close() { $('#book').close(); }
$('#book').onclose = () => { current = null; extras = {}; paint(); };
const show = () => { if (!ok()) return $('#when').scrollIntoView(); touched = true; current = null; form(); $('#book').showModal(); };
each('.go.book,#go3', b => b.onclick = show); $('#x').onclick = close; $('#book').onclick = e => { if (e.target === e.currentTarget) close(); };
let moving = false, ask = false;
function owner() {
  const mine = load().b, b = mine.find(x => x.id === last) || mine.at(-1), box = $('#own-msg'), btn = (t, f) => el('button', { type: 'button', textContent: t, onclick: () => { f(); paint(); } });
  if (!b) box.replaceChildren(el('blockquote', { textContent: 'Займите любой час на сайте, и сообщение о брони появится здесь.' }));
  else {
    let keys; const m = s => () => { put(b.id, { status: s }); moving = ask = false; };
    if (moving) { const o = [0, 1, 2, 3].map(i => addDays(T(), i)).flatMap(d => { const x = dayOf(b.hall, d, b.id); return x.windows.filter(h => x.starts[h] >= b.hours && !(d === b.date && h === b.hour)).map(h => [d, h]); }).slice(0, 6); keys = [...o.map(([d, h]) => btn(`${dayName(d, T())} ${hh(h)}`, () => { put(b.id, { date: d, hour: h, reminded: false, going: false }); ownDay = d; moving = false; })), btn('Не переносить', () => { moving = false; })]; }
    else if (ask) keys = [btn('Да, отменить', m('canceled')), btn('Нет', () => { ask = false; })];
    else keys = b.status === 'live' ? [btn('Приехали', m('came')), btn('Не приехали', m('noshow')), btn('Перенести', () => { moving = true; }), btn('Отменить', () => { ask = true; })] : b.status === 'came' ? [btn(`Получил ${rub(b.total)}`, m('done'))] : b.status === 'noshow' ? [btn('Всё-таки приехали', m('came'))] : [];
    box.replaceChildren(el('blockquote', { textContent: (b.status === 'live' ? 'Новая бронь\n' : '') + text(b) }), el('div', { className: 'keys' }, ...keys));
  }
  ownDay = D(ownDay) ? ownDay : day; const m = busy(hall), t = today0();
  $('#own-day').textContent = `${up(dayName(ownDay, T()))}${H().name ? ', ' + H().name : ''}`;
  $('#own-hours').replaceChildren(...Array.from({ length: C.close - C.open }, (_, i) => i + C.open).filter(h => ownDay !== t.date || (h + 1) * 60 > t.min).map(h => { const a = abs(ownDay, h), v = m.get(a), bk = m.has(a) && v !== null, x = el('button', { type: 'button', className: bk ? 'gst' : v === null ? 'off' : '', textContent: hh(h), disabled: bk, onclick: () => { const s = load(), i = s.closed.findIndex(c => same(hall).includes(c[0]) && c[1] === a); i < 0 ? s.closed.push([hall, a]) : s.closed.splice(i, 1); save(s); paint(); } }); x.setAttribute('aria-label', `${hh(h)}, ${bk ? 'бронь гостя' : v === null ? 'закрыт вами' : 'свободен'}`); return x; }));
  const L = C.halls.flatMap((_, i) => all(i)).filter(b => b.date === ownDay), of = (...s) => L.filter(b => s.includes(b.status)), add = (a, f) => a.reduce((s, b) => s + f(b), 0), real = of('live', 'came', 'done'), live = of('live', 'came', 'done', 'noshow');
  $('#own-rep').textContent = plain(reportText({ date: ownDay, bookings: live.length, guests: add(real, b => b.guests), hours: add(real, b => b.hours), prepaid: 0, came: of('came', 'done').length, waiting: of('live').length, noshow: of('noshow').length, canceled: of('canceled', 'refused').length, received: add(of('done'), b => b.total), due: add(of('live', 'came'), b => b.total), closed: load().closed.filter(c => c[1] >= abs(ownDay, C.open) && c[1] < abs(ownDay, C.close)).length }, T()));
}
$('#own-next').onclick = () => { const i = S.findIndex(d => d.date === ownDay); ownDay = S[(i + 1) % Math.min(7, S.length)].date; paint(); };
$('#reset').onclick = () => { mem = null; try { localStorage.removeItem(KEY); } catch {} last = ownDay = null; touched = false; paint(); };
paint(); addEventListener('storage', e => { if (e.key === KEY) paint(); }); setInterval(() => { if (!document.hidden && !$('#book').open) paint(); }, 30000);
const seen = new Set(), eye = new IntersectionObserver(es => { for (const e of es) seen[e.isIntersecting ? 'add' : 'delete'](e.target); $('#bar').hidden = seen.size > 0; }); each('.go.book,#own', b => eye.observe(b));
