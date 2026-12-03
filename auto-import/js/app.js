/* Сборка страницы из js/config.js. Править тексты — в config.js, не здесь. */
(() => {
  const S = window.SITE;
  if (!S) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Неразрывный пробел после коротких слов и перед тире — без висячих слов */
  const SHORT = /(^|[\s(«])((?:[а-яёА-ЯЁ]{1,2}|для|без|под|над|при|про|что|как|или|это|все|вас|нас|вам|наш|мы|вы|до|от|по|за|из|на)\s)/g;
  const nb = (t) => String(t ?? '')
    .replace(SHORT, (m, a, w) => a + w.trimEnd() + ' ')
    .replace(SHORT, (m, a, w) => a + w.trimEnd() + ' ')
    .replace(/\s—/g, ' —')
    .replace(/(\d)\s(?=\d{3}\b)/g, '$1 ')
    .replace(/(\d)\s(₽|дн|л\.|см|лет|года?|млн|тыс)/g, '$1 $2');
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (t) => esc(nb(t));
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
  const rub = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₽';
  const norm = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
  /* Не перерисовывать то, что уже стоит в HTML (без сдвигов и повторной отрисовки первого экрана) */
  const fill = (el, html) => { const t = document.createElement('div'); t.innerHTML = html; if (norm(t.textContent) !== norm(el.textContent)) el.innerHTML = html; };
  const num = (v) => Number(String(v).replace(/[^\d.,]/g, '').replace(',', '.')) || 0;

  /* ---------- Метрика: цели ---------- */
  const goal = (name) => { try { if (window.ym && S.metrikaId) window.ym(S.metrikaId, 'reachGoal', name); } catch (e) { /* нет счётчика */ } };
  window.__goal = goal;
  document.addEventListener('click', (e) => { const g = e.target.closest('[data-goal]'); if (g) goal(g.dataset.goal); });

  /* ---------- Простые подстановки ---------- */
  document.title = S.seo.title;
  const md = $('meta[name="description"]'); if (md) md.content = S.seo.description;
  $$('[data-bind]').forEach((el) => {
    const k = el.dataset.bind;
    if (k === 'logo') {
      if (S.brand.logoImg) el.innerHTML = `<img src="${esc(S.brand.logoImg)}" alt="${esc(S.brand.name)}" height="28">`;
      else el.textContent = S.brand.logoText;
      return;
    }
    if (k === 'phone') { el.textContent = S.contacts.phone; el.href = 'tel:' + S.contacts.phoneHref; return; }
    const v = get(k);
    if (v != null) fill(el, tx(v));
  });
  if (!S.demo) $$('[data-demo]').forEach((el) => el.remove());

  /* Первый экран */
  const hi = $('#hero-img'), im = S.hero.image;
  if (hi && im) {
    const set = im.widths.map((w) => `${im.src}-${w}.webp ${w}w`).join(', ');
    if (hi.getAttribute('srcset') !== set) { hi.srcset = set; hi.src = `${im.src}-${im.widths[0]}.webp`; }
    hi.alt = im.alt;
  }
  fill($('[data-list="hero.facts"]'), S.hero.facts.map((f) => `<div><dt>${tx(f.value)}</dt><dd>${tx(f.text)}</dd></div>`).join(''));
  const route = [...S.hero.route]; route[route.length - 1] = S.city.name;
  fill($('[data-list="hero.route"]'), route.map((r) => `<li>${tx(r)}</li>`).join(''));

  /* ---------- Калькулятор ---------- */
  const C = S.calc;
  const cBox = $('#calc-country');
  cBox.insertAdjacentHTML('beforeend', C.countries.map((c, i) =>
    `<label><input type="radio" name="country" value="${c.id}" ${i === 0 ? 'checked' : ''}><span>${esc(c.name)}</span></label>`).join(''));
  const fmtInput = (el) => { const n = num(el.value); el.value = n ? Math.round(n).toLocaleString('ru-RU') : ''; };
  const priceEl = $('#calc-price'), ccEl = $('#calc-cc'), hpEl = $('#calc-hp');
  const country = () => C.countries.find((c) => c.id === ($('input[name="country"]:checked') || {}).value) || C.countries[0];
  let lastCalc = null;

  const band = (list, v) => list.find((b) => v <= b.upTo) || list[list.length - 1];
  function calculate() {
    const c = country();
    const price = num(priceEl.value), cc = num(ccEl.value), hp = num(hpEl.value);
    const age = ($('input[name="age"]:checked') || {}).value || '3to5';
    const rate = C.rates[c.currency], eur = C.rates.EUR;
    const carRub = price * rate * (1 + C.bankFeePct / 100);
    const valueRub = price * rate;
    const valueEur = valueRub / eur;
    let duty;
    if (age === 'u3') { const b = band(C.dutyUnder3, valueEur); duty = Math.max(valueEur * b.pct / 100, cc * b.minPerCc) * eur; }
    else { const b = band(C.dutyByCc, cc); duty = cc * (age === '3to5' ? b.age3to5 : b.over5) * eur; }
    const highPower = hp > C.util.powerLimit;
    const util = highPower ? 0 : (age === 'u3' ? C.util.under3 : C.util.over3);
    const fee = band(C.customsFee, valueRub).fee;
    const rows = [
      ['Автомобиль', `${price.toLocaleString('ru-RU')} ${c.symbol} по курсу ${C.rates[c.currency]} + ${C.bankFeePct}% за перевод`, carRub],
      ['Пошлина', age === 'u3' ? 'до 3 лет: процент от цены' : 'по объёму двигателя', duty],
      ['Утильсбор', highPower ? `мощнее ${C.util.powerLimit} л. с.: посчитает менеджер` : 'для личного пользования', highPower ? null : util],
      ['Таможенное оформление', 'сбор по таможенной стоимости', fee],
      ['Доставка ' + S.city.to, c.name + ' → Владивосток → ' + S.city.name, c.delivery],
      ['Брокер, СБКТС, ЭПТС', 'документы для учёта', C.brokerFee],
      ['Наши услуги', 'оплата после выдачи', C.companyFee],
    ];
    const total = rows.reduce((s, r) => s + (r[2] || 0), 0);
    $('#calc-rows').innerHTML = rows.map(([t, sub, v]) =>
      `<div><dt>${tx(t)}<small>${tx(sub)}</small></dt><dd>${v == null ? 'отдельно' : rub(v)}</dd></div>`).join('');
    const totalText = price ? rub(total) + (highPower ? ' + утильсбор' : '') : '—';
    setTotal(price ? total : 0, totalText);
    $('#calc-note').textContent = nb(`${C.note} Курс на ${C.ratesDate}. Срок: ${c.days}.`);
    $('#calc-cur').textContent = c.label;
    lastCalc = price ? { country: c.name, price: `${price.toLocaleString('ru-RU')} ${c.symbol}`, age: { u3: 'до 3 лет', '3to5': '3–5 лет', o5: 'старше 5 лет' }[age], cc, hp, total: totalText.replace(/ /g, ' ') } : null;
  }
  let shown = 0;
  function setTotal(v, text) {
    const el = $('#calc-total');
    if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches && v && shown) {
      const o = { v: shown };
      gsap.to(o, { v, duration: .6, ease: 'power3.out', onUpdate: () => { el.textContent = rub(o.v); }, onComplete: () => { el.textContent = text; } });
    } else el.textContent = text;
    shown = v;
  }
  let calcTouched = false;
  $('#calc-form').addEventListener('input', (e) => {
    if (!calcTouched) { calcTouched = true; goal('calc_use'); }
    if (e.target.name === 'country') { const c = country(); priceEl.value = c.example.toLocaleString('ru-RU'); }
    calculate();
  });
  [priceEl, ccEl, hpEl].forEach((el) => el.addEventListener('blur', () => { fmtInput(el); }));
  calculate();
  $('#calc-send').addEventListener('click', () => {
    const f = $('#lead-form');
    if (lastCalc && f) {
      const car = f.elements.car;
      if (!car.value) car.value = `${lastCalc.country}, ${lastCalc.price}, ${lastCalc.age}, ${lastCalc.cc} см³`;
      f.dataset.calc = JSON.stringify(lastCalc);
    }
  });

  /* ---------- Каталог ---------- */
  const cname = (id) => (C.countries.find((c) => c.id === id) || {}).name || '';
  const list = $('#cat-list');
  list.innerHTML = S.catalog.cars.map((a) => `
    <li class="card" data-country="${a.country}">
      <div class="card__img">
        <img src="${esc(a.img)}-640.webp" srcset="${esc(a.img)}-640.webp 640w, ${esc(a.img)}-960.webp 960w" sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 400px" width="960" height="640" alt="${esc(a.alt)}" loading="lazy" decoding="async">
        ${S.demo ? '<span class="demo-tag">фото для примера</span>' : ''}
      </div>
      <div class="card__body">
        <span class="card__flag">${tx(cname(a.country))} · ${a.year}</span>
        <h3 class="card__model">${esc(a.model)}</h3>
        <p class="card__spec">${tx(a.engine)}</p>
        <div class="card__price"><strong>${rub(a.price)}</strong><span>под ключ, ${a.days} дн.</span></div>
      </div>
    </li>`).join('') + `
    <li class="card card--cta">
      <div><h3>${tx(S.catalog.cta.title)}</h3><p>${tx(S.catalog.cta.text)}</p></div>
      <a class="btn btn--light" href="#zayavka" data-goal="catalog_pick">${tx(S.catalog.cta.button)}</a>
    </li>`;
  const filt = $('#cat-filter');
  const used = [...new Set(S.catalog.cars.map((a) => a.country))];
  filt.innerHTML = `<button type="button" class="chip" aria-pressed="true" data-c="all">Все</button>` +
    C.countries.filter((c) => used.includes(c.id)).map((c) => `<button type="button" class="chip" aria-pressed="false" data-c="${c.id}">${esc(c.name)}</button>`).join('');
  filt.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    $$('.chip', filt).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.card[data-country]', list).forEach((card) => { card.hidden = b.dataset.c !== 'all' && card.dataset.country !== b.dataset.c; });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });

  /* ---------- Сделка ---------- */
  $('#proc-steps').insertAdjacentHTML('beforeend', S.process.steps.map((s) =>
    `<li class="step"><h3>${tx(s.title)}</h3><span class="step__pay">${tx(s.pay)}</span><p>${tx(s.text)}</p></li>`).join(''));

  /* ---------- Гарантии ---------- */
  const L = S.legal, K = S.contacts;
  const legalRows = [['ИНН', L.inn], ['ОГРН', L.ogrn], ['КПП', L.kpp], ['Юр. адрес', L.legalAddress], ['Счёт', L.bank], ['Офис', K.address + ', ' + K.hours], ['Работаем с', L.since + ' года']];
  $('#legal-rows').innerHTML = legalRows.filter((r) => r[1]).map(([k, v]) => `<div><dt>${tx(k)}</dt><dd>${tx(v)}</dd></div>`).join('');
  $('#egrul-link').href = L.egrulUrl;
  if (L.contractUrl) { const a = $('#contract-link'); a.href = L.contractUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Скачать образец договора'; }
  $('#contract-points').innerHTML = S.trust.contractPoints.map((p) => `<li>${tx(p)}</li>`).join('');
  const ti = $('#trust-img'), tim = S.trust.image;
  if (ti && tim) { ti.srcset = tim.widths.map((w) => `${tim.src}-${w}.webp ${w}w`).join(', '); ti.sizes = '(max-width: 1000px) 100vw, 400px'; ti.src = `${tim.src}-${tim.widths[0]}.webp`; ti.alt = tim.alt; }

  /* ---------- Отзывы ---------- */
  const R = S.reviews;
  if (R.rating && R.rating.count) {
    const el = $('#rev-rating'); el.hidden = false;
    el.innerHTML = tx(`${R.rating.value} из 5 на ${R.rating.source}, ${R.rating.count} отзывов`) + (R.rating.url ? ` · <a href="${esc(R.rating.url)}" target="_blank" rel="noopener">читать</a>` : '');
  }
  $('#rev-list').innerHTML = R.items.map((r) => `
    <li class="review">
      ${S.demo ? '<span class="demo-tag">ДЕМО — пример отзыва</span>' : ''}
      <blockquote>${tx(r.text)}</blockquote>
      <footer><b>${tx(r.name)}</b>, ${tx(r.car)}</footer>
    </li>`).join('');

  /* ---------- Вопросы ---------- */
  $('#faq-list').innerHTML = S.faq.items.map((f) => `<details><summary>${tx(f.q)}</summary><p>${tx(f.a)}</p></details>`).join('');

  /* ---------- Каналы связи ---------- */
  const CH = {
    whatsapp: { name: 'WhatsApp', on: !!K.whatsapp, url: (t) => `https://wa.me/${K.whatsapp}?text=${encodeURIComponent(t)}`, show: K.phone },
    telegram: { name: 'Telegram', on: !!K.telegram, url: (t) => `https://t.me/${K.telegram}?text=${encodeURIComponent(t)}`, show: '@' + K.telegram },
    max: { name: 'MAX', on: !!K.max, url: () => K.max, show: 'чат в MAX' },
    call: { name: 'Позвоните мне', on: true, url: null, show: K.phone },
  };
  const channels = S.lead.channels.filter((c) => CH[c] && CH[c].on);
  $('#lead-channel').insertAdjacentHTML('beforeend', channels.map((c, i) =>
    `<label><input type="radio" name="channel" value="${c}" ${i === 0 ? 'checked' : ''}><span>${esc(CH[c].name)}</span></label>`).join(''));
  const contacts = [['Телефон', K.phone, 'tel:' + K.phoneHref, 'click_phone']];
  if (K.whatsapp) contacts.push(['WhatsApp', CH.whatsapp.show, CH.whatsapp.url(S.lead.message), 'click_whatsapp']);
  if (K.telegram) contacts.push(['Telegram', CH.telegram.show, `https://t.me/${K.telegram}`, 'click_telegram']);
  if (K.max) contacts.push(['MAX', 'написать в MAX', K.max, 'click_max']);
  if (K.telegramChannel) contacts.push(['Канал', 'выдачи и отчёты', K.telegramChannel, 'click_channel']);
  contacts.push(['Офис', K.address, K.mapUrl || '', '']);
  $('#lead-contacts').innerHTML = contacts.map(([k, v, h, g]) => `<li><span>${tx(k)}</span>${h ? `<a href="${esc(h)}" ${h.startsWith('http') ? 'target="_blank" rel="noopener"' : ''} ${g ? `data-goal="${g}"` : ''}>${tx(v)}</a>` : tx(v)}</li>`).join('');

  /* Подвал */
  $('#foot-req').innerHTML = [['Компания', S.brand.legalName], ['ИНН', L.inn], ['ОГРН', L.ogrn], ['Адрес', K.address], ['Почта', K.email], ['Часы', K.hours]]
    .map(([k, v]) => `<div><dt>${tx(k)}</dt><dd>${tx(v)}</dd></div>`).join('');

  /* ---------- Заявка ---------- */
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('is-on'), 4200); };
  const form = $('#lead-form');
  const buildText = () => {
    const f = form.elements;
    const lines = [S.lead.message, `Имя: ${f.name.value.trim()}`, `Телефон: ${f.phone.value.trim()}`];
    if (f.car.value.trim()) lines.push(`Ищу: ${f.car.value.trim()}`);
    if (form.dataset.calc) {
      const c = JSON.parse(form.dataset.calc);
      lines.push(`Расчёт с сайта: ${c.country}, ${c.price}, ${c.age}, ${c.cc} см³, ${c.hp} л. с. — ${c.total}`);
    }
    lines.push(`Ответить: ${CH[(form.querySelector('input[name="channel"]:checked') || {}).value || 'call'].name}`);
    return lines.join('\n');
  };
  window.__buildLeadText = buildText;
  const setErr = (input, bad) => input.closest('.field').classList.toggle('is-invalid', bad);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    const nameBad = f.name.value.trim().length < 2;
    const digits = f.phone.value.replace(/\D/g, '');
    const phoneBad = digits.length < 10 || digits.length > 11;
    setErr(f.name, nameBad); setErr(f.phone, phoneBad);
    const consentBad = !f.consent.checked;
    $('.field__err--consent').classList.toggle('is-shown', consentBad);
    if (nameBad || phoneBad || consentBad) { (nameBad ? f.name : phoneBad ? f.phone : f.consent).focus(); return; }
    const text = buildText();
    const ch = (form.querySelector('input[name="channel"]:checked') || {}).value || 'call';
    try { await navigator.clipboard.writeText(text); } catch (err) { /* без буфера обмена */ }
    goal('lead_' + ch);
    const after = $('#lead-after');
    if (ch === 'call') {
      // На сайте клиента: заявка уходит боту в Telegram владельца (см. PERSONALIZE.md, шаг 8)
      after.hidden = false;
      after.innerHTML = tx('Заявка собрана. В демо она не отправляется: на сайте клиента её получит бот в Telegram владельца. Текст скопирован.');
      toast('Текст заявки скопирован');
      return;
    }
    const url = CH[ch].url(text);
    after.hidden = false;
    after.innerHTML = `${tx('Текст заявки скопирован. Если чат не открылся, нажмите')} <a href="${esc(url)}" target="_blank" rel="noopener">${tx('открыть ' + CH[ch].name)}</a>.`;
    toast(ch === 'max' ? 'Текст скопирован — вставьте его в чат MAX' : 'Открываем ' + CH[ch].name + '…');
    window.open(url, '_blank', 'noopener');
  });
  ['name', 'phone'].forEach((n) => form.elements[n].addEventListener('input', () => setErr(form.elements[n], false)));
  form.elements.consent.addEventListener('change', () => $('.field__err--consent').classList.remove('is-shown'));

  /* ---------- Куки и Метрика ---------- */
  const ck = $('#cookie');
  const loadMetrika = () => {
    if (!S.metrikaId || window.ym) return;
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(S.metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  };
  let choice = null; try { choice = localStorage.getItem('cookie-choice'); } catch (e) { /* приватный режим */ }
  if (choice === 'all') loadMetrika();
  if (!choice) setTimeout(() => { ck.hidden = false; }, 1200);
  ck.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cookie]'); if (!b) return;
    try { localStorage.setItem('cookie-choice', b.dataset.cookie); } catch (err) { /* ничего */ }
    ck.hidden = true;
    if (b.dataset.cookie === 'all') loadMetrika();
  });
  $('#cookie-open').addEventListener('click', () => { ck.hidden = false; });

  /* ---------- Шапка и нижняя панель ---------- */
  const nav = $('.nav'), bar = $('#bar'), heroEl = $('.hero'), leadEl = $('#zayavka');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('is-scrolled', y > 8);
    const past = y > heroEl.offsetHeight * 0.8;
    const r = leadEl.getBoundingClientRect();
    bar.classList.toggle('is-on', past && !(r.top < innerHeight && r.bottom > 0));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();
