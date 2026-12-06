# Lavah — сайт бургерной с доставкой

Интернет-магазин фастфуда для Ташкента: меню, корзина, доставка по зонам и самовывоз, вход по SMS-коду, оплата наличными, картой курьеру, через Payme и Click, отслеживание заказа, кабинет клиента и админка. Языки: русский, узбекский, английский.

«Lavah» — временное название: замените его в `lib/site.ts` и `messages/*.json`.

Как всё устроено и почему: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Дизайн-токены: [DESIGN.md](DESIGN.md).

## Стек

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, PostgreSQL (Neon) + Prisma 7, next-intl, React Hook Form + Zod, Zustand, Leaflet + OpenStreetMap, Playwright.

## Локальный запуск

Нужен Node.js 20+.

```powershell
npm install
copy .env.example .env
```

Заполните в `.env` хотя бы `DATABASE_URL`, `DIRECT_URL`, `OTP_SECRET` и `ADMIN_PHONE` (см. таблицу ниже), затем:

```powershell
npm run db:deploy
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

Сайт: http://localhost:3000, админка: http://localhost:3000/admin (вход по номеру из `ADMIN_PHONE`).

Без ключей Eskiz в режиме разработки SMS-код печатается в консоль сервера. В production без Eskiz вход невозможен: фиксированного кода нет.

**Без Neon:** `npm run db:local` поднимает локальную Postgres (Prisma, без Docker). Строки подключения он выводит при запуске; подробнее в разделе «Локальная разработка без Neon» в ARCHITECTURE.md.

## Переменные окружения

| Переменная | Обязательна | Что это |
|---|---|---|
| `DATABASE_URL` | да | Neon, pooled-строка (хост с `-pooler`): для сайта |
| `DIRECT_URL` | да | Neon, прямая строка: для миграций и seed |
| `NEXT_PUBLIC_SITE_URL` | да | Адрес сайта, например `https://lavah.uz`. Из него строятся ссылки возврата с оплаты, sitemap, canonical |
| `OTP_SECRET` | да | Случайная строка от 16 символов (`openssl rand -base64 32`): ключ хеширования SMS-кодов |
| `ADMIN_PHONE` | для seed | Номер `+998XXXXXXXXX`, который `db:seed` сделает администратором |
| `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`, `ESKIZ_FROM` | для входа | Eskiz.uz. Текст SMS должен совпадать с шаблоном, одобренным в кабинете Eskiz (`server/services/otp.ts`) |
| `PAYME_MERCHANT_ID`, `PAYME_KEY`, `PAYME_TEST_MODE` | для Payme | ID кассы и ключ. Песочница: TEST_KEY и `"true"`; боевая касса: key и `"false"` |
| `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET_KEY` | для Click | Данные сервиса из кабинета Click |
| `BLOB_READ_WRITE_TOKEN` | нет | Vercel Blob для загрузки фото товаров. Без него фото задаются ссылкой на images.unsplash.com |
| `DEMO_MODE` | нет | `"true"` — демо для портфолио: без Eskiz код входа показывается на экране, вверху сайта полоска «Демо-версия». Для настоящего магазина не задавайте |
| `CRON_SECRET` | на Vercel | Любая длинная случайная строка: защищает ежедневную очистку `/api/cron/cleanup` |

Без ключей Payme или Click этот способ оплаты просто скрыт. При старте сервер пишет в лог, что не настроено (`instrumentation.ts`).

## Деплой: Vercel + Neon

1. **База.** Создайте проект в [Neon](https://neon.tech), регион поближе к региону функций Vercel (например, Frankfurt). В Connect возьмите две строки: pooled → `DATABASE_URL`, direct → `DIRECT_URL`.
2. **Схема и данные.** На своём компьютере, с этими строками в `.env`:
   ```powershell
   npm run db:deploy
   ```
   ```powershell
   npm run db:seed
   ```
   Seed создаёт демо-меню, зоны доставки, промокоды и администратора. Меню он заполняет только в пустой базе, поэтому повторный запуск (например, чтобы назначить нового `ADMIN_PHONE`) правки из админки не перетирает. Меню, цены, фото, часы работы и зоны дальше правятся в админке.
3. **Проект на Vercel.** Импортируйте репозиторий (Framework: Next.js, всё по умолчанию). В Settings → Environment Variables добавьте переменные из таблицы, `NEXT_PUBLIC_SITE_URL` — ваш домен. Если подключали Neon через интеграцию Vercel, она создаёт `DATABASE_URL` и `DATABASE_URL_UNPOOLED`: значение второй скопируйте в `DIRECT_URL`.
4. **Хранилище фото (по желанию).** Vercel → Storage → Blob → Create, подключить к проекту: токен появится сам.
5. **Деплой.** После первого деплоя Vercel сам запустит ежедневную очистку из `vercel.json` (03:00 по Ташкенту).
6. **Домен.** Добавьте домен в Settings → Domains и обновите `NEXT_PUBLIC_SITE_URL`, затем Redeploy.

**Миграции при обновлениях.** Если в обновлении есть новые файлы в `prisma/migrations/`, перед деплоем выполните `npm run db:deploy` с боевыми строками. Сборка миграции сама не запускает, чтобы preview-деплои не меняли боевую базу.

### Подключение SMS и касс

- **Eskiz:** зарегистрируйтесь на eskiz.uz, согласуйте шаблон текста «Lavah: код для входа XXXXXX. Никому его не сообщайте.» (с вашим названием), впишите email и пароль.
- **Payme:** в кабинете веб-кассы Endpoint URL `https://<домен>/api/payments/payme`, поле счёта `order_id`, тип «одноразовый». Сначала пройдите сценарии песочницы test.paycom.uz с TEST_KEY и `PAYME_TEST_MODE="true"`, потом переключите на боевой key и `"false"`.
- **Click:** в кабинете адреса Prepare `https://<домен>/api/payments/click/prepare` и Complete `https://<домен>/api/payments/click/complete`.

Подробности протоколов: ARCHITECTURE.md, разделы «Оплата» и «Подключение касс».

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | Режим разработки |
| `npm run build`, `npm start` | Production-сборка и запуск |
| `npm run typecheck`, `npm run lint` | Проверка типов и ESLint |
| `npm test` | Unit-тесты (цены, доставка, OTP, подписи касс) |
| `npm run test:e2e` | Playwright: 30 сценариев на production-сборке (нужен Microsoft Edge и запущенная БД) |
| `npm run db:deploy` | Применить миграции |
| `npm run db:migrate` | Создать миграцию после правки `schema.prisma` (разработка) |
| `npm run db:seed` | Демо-данные и администратор |
| `npm run db:studio` | Просмотр базы |
| `npm run db:local` | Локальная Postgres без Docker |

## Перед запуском в работу

- [ ] Название, телефон, адрес, часы работы, зоны доставки и минимальная сумма — в админке (Настройки) и `lib/site.ts`.
- [ ] Демо-меню заменено своим: товары, цены, фото, допы.
- [ ] Демо-промокоды из seed (LAVAH10 и др.) выключены или заменены в админке.
- [ ] Eskiz одобрил шаблон SMS, вход проверен на реальном номере.
- [ ] Payme и Click прошли проверку песочницы, включены боевые ключи, `PAYME_TEST_MODE="false"`.
- [ ] Тестовый заказ с каждой оплатой проведён и отменён/возвращён через кабинет провайдера.
- [ ] `NEXT_PUBLIC_SITE_URL` — боевой домен, `CRON_SECRET` задан.
- [ ] В логе Vercel после старта нет строки «Не настроено» с нужными вам пунктами.

## Что пока не сделано

- Фискальные данные чека (коды ИКПУ) для Payme и Click — добавятся, когда касса потребует.
- Возврат денег делается в кабинете провайдера; админка показывает, какой заказ требует возврата.
- Кабинет курьера, push-уведомления, пагинация в админке (последние 100 заказов и клиентов), перевод админки.
- Лимиты запросов на публичные API пересчёта корзины и статуса — при необходимости через Vercel Firewall.
- Геокодер — бесплатный Nominatim (до 1 запроса в секунду); при большом потоке заменить на платный.
