"""Быстрая копия демо «Рейс» под конкретного лида (для показа и видео, не для запуска).

  python -I tools/personalize.py client.json

client.json:
  {"slug": "avtosity", "name": "Автосити", "prefix": "АС", "city": "krasnodar",
   "phone": "+7 918 152-10-01", "office": "Краснодар, Шоссейная ул., 83а", "accent": "#FFB547"}

Копия ложится в demos/clients/<slug>/ (рядом с reis). Плашка «демо» остаётся:
реквизиты, отзывы и трекер — примеры, пока клиент не дал свои.
Города: novosibirsk, krasnodar (добавить новый — словарь CITIES ниже).
"""
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CITIES = {
    'novosibirsk': None,  # демо уже под Новосибирск
    'krasnodar': {
        'name': 'Краснодар', 'in': 'в Краснодаре', 'to': 'до Краснодара', 'from': 'из Краснодара',
        'lat': 45.04, 'lon': 38.98, 'index': '350000',
        # автовоз дальше, чем до Новосибирска: +120 000 ₽ и +8 дней
        'extra_cost': 120000, 'extra_days': 8,
        'land': "[43.11, 131.88, 'Владивосток'], [48.48, 135.07, 'Хабаровск'], [52.03, 113.5, 'Чита'], "
                "[52.29, 104.28, 'Иркутск'], [55.03, 82.92, 'Новосибирск'], [56.84, 60.6, 'Екатеринбург'], "
                "[53.2, 50.15, 'Самара'], [48.7, 44.5, 'Волгоград'], [47.23, 39.72, 'Ростов-на-Дону'], [45.04, 38.98, '']",
        'near': 'Краснодар',
    },
}


def sub(s, old, new, count=1):
    if old not in s:
        raise SystemExit(f'не нашёл в config.js: {old[:60]}')
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)


def main(cfg_path):
    c = json.load(open(cfg_path, encoding='utf-8'))
    dst = os.path.join(os.path.dirname(ROOT), 'clients', c['slug'])
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(ROOT, dst, ignore=shutil.ignore_patterns('_backup*', '_gen', '_shots', 'tools', '*.md'))
    p = os.path.join(dst, 'js', 'config.js')
    s = open(p, encoding='utf-8').read()

    name = c['name']
    s = sub(s, "name: 'Тихий рейс',", f"name: '{name}',")
    s = sub(s, "legalName: 'ООО «Тихий рейс»',", f"legalName: 'ООО «{name}»',")
    s = s.replace('Тихий рейс — авто', f'{name} — авто')
    if c.get('prefix'):
        s = sub(s, "contractPrefix: 'ТР',", f"contractPrefix: '{c['prefix']}',")
        s = s.replace("'ТР-", f"'{c['prefix']}-").replace('ТР-04', f"{c['prefix']}-04").replace('ТР-03', f"{c['prefix']}-03")
    if c.get('accent'):
        s = re.sub(r"accent: '#[0-9A-Fa-f]{6}'", f"accent: '{c['accent']}'", s, count=1)
    if c.get('phone'):
        digits = re.sub(r'\D', '', c['phone'])
        s = sub(s, "phone: '+7 900 000-00-00',", f"phone: '{c['phone']}',")
        s = sub(s, "phoneHref: '+79000000000',", f"phoneHref: '+{digits}',")
        s = sub(s, "whatsapp: '79000000000',", f"whatsapp: '{digits}',")

    city = CITIES[c.get('city', 'novosibirsk')]
    if city:
        s = sub(s, "name: 'Новосибирск', in: 'в Новосибирске', to: 'до Новосибирска', from: 'из Новосибирска',\n    lat: 55.03, lon: 82.92,",
                f"name: '{city['name']}', in: '{city['in']}', to: '{city['to']}', from: '{city['from']}',\n    lat: {city['lat']}, lon: {city['lon']},")
        s = re.sub(r"land: \[\n.*?\n  \],", "land: [\n    " + city['land'] + ",\n  ],", s, count=1, flags=re.S)
        for cid in ('kr', 'cn', 'jp'):
            m = re.search(rf"id: '{cid}'.*?delivery: (\d+), days: (\d+)", s)
            s = s[:m.start(1)] + str(int(m.group(1)) + city['extra_cost']) + ', days: ' + str(int(m.group(2)) + city['extra_days']) + s[m.end(2):]
        kr_delivery = int(re.search(r"id: 'kr'.*?delivery: (\d+)", s).group(1))
        s = sub(s, "['Доставка до Новосибирска', 230000]", f"['Доставка {city['to']}', {kr_delivery}]")
        s = sub(s, "day: 'дни 18–30'", f"day: 'дни 18–{30 + city['extra_days']}'")
        s = sub(s, "day: 'день 32'", f"day: 'день {32 + city['extra_days']}'")
        s = s.replace('в Новосибирске', city['in']).replace("city: 'Новосибирск'", f"city: '{city['near']}'").replace("city: 'Бердск'", f"city: '{city['near']}'")
        s = re.sub(r"days: (3\d), price", lambda m: f"days: {int(m.group(1)) + city['extra_days']}, price", s)
        office = c.get('office', f"{city['name']}, ул. Примерная, 1, офис 101")
        s = sub(s, "office: 'Новосибирск, ул. Примерная, 1, офис 101',", f"office: '{office}',")
        s = sub(s, "'630000, г. Новосибирск, ул. Примерная, д. 1, офис 101'", f"'{city['index']}, г. {office}'")
    open(p, 'w', encoding='utf-8').write(s)
    if c.get('prefix'):
        ip = os.path.join(dst, 'index.html')
        h = open(ip, encoding='utf-8').read().replace('Номер договора, ТР-0412', f"Номер договора, {c['prefix']}-0412")
        open(ip, 'w', encoding='utf-8').write(h)
    left = [l for l in s.splitlines() if 'Новосибирск' in l and 'Новосибирск\'' not in l]
    print('готово:', dst)
    if city and left:
        print('проверь строки с Новосибирском:', *left, sep='\n  ')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
