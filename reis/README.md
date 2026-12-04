# «Рейс» — демо-сайт привоза авто из Кореи, Китая и Японии

Сайт сделан как одна сцена с прокруткой. Путь машины разбит на семь глав: аукцион → осмотр → порт → море → таможня → автовоз → ключи. Через все главы идёт линия маршрута, а в главе «Море» карта закрепляется на экране и по ней идёт судно. Глава «Договор и платежи» оформлена как бумажное досье.

Демо: компания, реквизиты, номера договоров, выдачи и отзывы выдуманы. Все фото взяты для примера. Страница закрыта от поиска (`noindex`).

## Запуск
Подойдёт любой статический сервер, например `python -m http.server` в этой папке, затем откройте `index.html`. Сборка не нужна.

## Что где
- `js/config.js` — всё о клиенте: тексты, контакты, реквизиты, маршрут, курсы, трекер, фото. Шаги описаны в [PERSONALIZE.md](PERSONALIZE.md).
- `js/build.js` собирает страницу из конфига: сначала первый экран, остальное после первого кадра.
- `js/tracker.js` — трекер «Где моя машина» с источниками `demo` и `sheet` (Google Таблица).
- `js/calc.js` — калькулятор «под ключ». `js/lead.js` — заявка в WhatsApp, Telegram или MAX, плюс бот владельца по желанию.
- `js/map.js` и `data/geo.js` — карта морей и маршрут (SVG, контуры Natural Earth).
- `js/boot.js` загружает тяжёлое после первого экрана: карту, GSAP, ScrollTrigger, SplitText, Lenis и `js/motion.js` (сцены прокрутки).
- `css/site.css` — стили. Цвета и грейд фото задаются переменными в `:root`.
- `privacy.html`, `consent.html` (152-ФЗ, шаблон, перед запуском показать юристу), `docs/dogovor-obrazec.html` (образец договора).
- `tools/prep_photos.py` — фото клиента в webp нужных ширин, с размытием номеров.
- `design/` — решения по дизайну (COMMIT-SHEET, DESIGN, STORYBOARD).
- `_shots/` — скриншоты проверки (1440, 1024, 390) и отчёт Lighthouse.

## Проверка
- Lighthouse (телефон, headless Edge, 04.12 после приёмки): производительность 92–97 (разброс между прогонами), доступность 100, лучшие практики 100. SEO 63 только из-за `noindex`, на сайте клиента его убирают.
- Консоль чистая, горизонтальной прокрутки нет на 1440, 1024 и 390. Если в системе выбрано «уменьшить движение», сцены прокрутки отключаются, а карта сразу показывает весь путь.

## Фото — лицензии и авторы
Все фото взяты с Wikimedia Commons. Номера, эмблемы марок, названия судов и компаний и лица размыты, фото обрезаны и приведены к общему цветовому грейду. Производные снимков CC BY-SA распространяются на тех же условиях (CC BY-SA 4.0), снимок CC BY 3.0 — с указанием автора (таблица ниже и подпись в подвале). Замены 04.12 (приёмка критиком): аукцион, машина трекера и досье (Kia K5 2,0 — до 160 л. с., чтобы утильсбор в расчёте был честным), кадры осмотра, одна выдача; старые car-carnival и car-lc300 перенесены в «На удаление».

| Файл на сайте | Исходник | Автор | Лицензия |
|---|---|---|---|
| hero-ship | [Car carrier vessel LIBERTY PEACE, Puget Sound](https://commons.wikimedia.org/wiki/File:Car_carrier_vessel_LIBERTY_PEACE,_sailing_in_the_Puget_Sound_(20240219).jpg) | FPTI | CC0 |
| ch-auction | [Parking lot at HAA Kobe](https://commons.wikimedia.org/wiki/File:Parking_lot_at_HAA_Kobe.jpg) (площадка аукциона HAA Kobe) | Laitr Keiows | CC BY 3.0 |
| car-k5, insp-wheel | [Kia K5 DL3 PE Snow White Pearl (18)](https://commons.wikimedia.org/wiki/File:Kia_K5_DL3_PE_Snow_White_Pearl_(18).jpg) | Damian B Oh | CC BY-SA 4.0 |
| insp-front | [Kia K5 DL3 PE Snow White Pearl (22)](https://commons.wikimedia.org/wiki/File:Kia_K5_DL3_PE_Snow_White_Pearl_(22).jpg) | Damian B Oh | CC BY-SA 4.0 |
| insp-rear | [Kia K5 DL3 PE Snow White Pearl (30)](https://commons.wikimedia.org/wiki/File:Kia_K5_DL3_PE_Snow_White_Pearl_(30).jpg) | Damian B Oh | CC BY-SA 4.0 |
| insp-interior | [Kia K5 Prestige DL3 PE Black (8)](https://commons.wikimedia.org/wiki/File:Kia_K5_Prestige_DL3_PE_Black_(8).jpg) | Damian B Oh | CC BY-SA 4.0 |
| car-corolla-cross | [Toyota Corolla Cross Hybrid Z](https://commons.wikimedia.org/wiki/File:Toyota_Corolla_Cross_Hybrid_Z.jpg) | TTTNIS | CC0 |
| ch-port | [Colombo Express in Altenwerder at night](https://commons.wikimedia.org/wiki/File:Colombo_Express_in_Altenwerder_at_night-799096.jpeg) | Martin Damboldt | CC0 |
| ch-customs | [Zolotoy Bridge (October 2024)](https://commons.wikimedia.org/wiki/File:Zolotoy_Bridge_(October_2024)-0_14.jpg) | Vyacheslav Bukharov | CC BY-SA 4.0 |
| ch-truck | [Car-carrying Trailer on Highway 407](https://commons.wikimedia.org/wiki/File:Car-carrying_Trailer_on_Highway_407,_August_15_2025.jpg) | Dillan Payne | CC BY-SA 4.0 |
| ch-keys | [Someone handing a key over](https://commons.wikimedia.org/wiki/File:Someone_handing_a_key_over.jpg) | Kaboompics | CC0 |
| car-alphard | [2023 Toyota Alphard Hybrid X E-Four](https://commons.wikimedia.org/wiki/File:2023_Toyota_Alphard_Hybrid_X_E-Four.jpg) | TTTNIS | CC0 |
| car-zeekr | [Zeekr 001 facelift](https://commons.wikimedia.org/wiki/File:Zeekr_001_facelift_004.jpg) | JustAnotherCarDesigner | CC0 |
| car-palisade | [Hyundai Palisade 2023](https://commons.wikimedia.org/wiki/File:Hyundai_Palisade_2023.jpg) | Calreyn88 | CC0 |
| car-vezel | [2024 Honda Vezel e:HEV Z](https://commons.wikimedia.org/wiki/File:2024_Honda_Vezel_e-HEV_Z.jpg) | TTTNIS | CC0 |

`img/share.jpg` сделан из hero-ship. Карта построена по данным [Natural Earth](https://www.naturalearthdata.com/) (общественное достояние), 1:50m.

## Шрифты и библиотеки
- Sofia Sans Extra Condensed, Sofia Sans (Lettersoup) и IBM Plex Mono (IBM) распространяются по SIL Open Font License 1.1. Подключены локально, woff2, кириллица и латиница. Латинские наборы урезаны до нужных знаков.
- GSAP, ScrollTrigger и SplitText — GreenSock Standard License (бесплатно, в том числе для коммерческих сайтов). Lenis — MIT.
