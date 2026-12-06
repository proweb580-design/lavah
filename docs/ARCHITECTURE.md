# Архитектура: сайт бургерной

Документ этапа 2. Описывает решения, которые дальше реализуются в коде. Если код и документ расходятся, правится документ.

## 1. Стек и версии

| Слой | Решение | Почему |
|---|---|---|
| Фреймворк | Next.js 16 (App Router), TypeScript strict | По ТЗ |
| UI | Tailwind CSS + shadcn/ui (стиль `luma`/`maia`, тема из `DESIGN.md`), Lucide | Скилл `shadcn`, этап 1 |
| Анимации | CSS transitions + View Transitions API | Скиллы `emil-design-eng`, `vercel-react-view-transitions`; без отдельной библиотеки анимаций |
| БД | PostgreSQL в Neon | Выбор пользователя |
| ORM | Prisma 7.10 (последний стабильный; 8.x пока RC) | По ТЗ |
| Авторизация | Свои сессии в БД: телефон + SMS-код, httpOnly-cookie | Вход только по телефону; Auth.js здесь лишняя зависимость, а сессию в БД можно отозвать сразу |
| Формы | React Hook Form + Zod; одни и те же Zod-схемы на клиенте и сервере | По ТЗ |
| Клиентское состояние | Zustand + `persist` (корзина, избранное) | По ТЗ |
| i18n | next-intl, сегмент `[locale]`: `ru` (по умолчанию), `uz`, `en` | Стандарт для App Router |
| Карта и адрес | Leaflet + OpenStreetMap, геокодинг Nominatim | Бесплатно, без ключа; заменяется на Яндекс.Карты одной реализацией |
| Файлы | Vercel Blob для фото, загружаемых в админке | Деплой на Vercel; демо-фото берутся по URL с Unsplash |
| SMS | Eskiz.uz (интерфейс `SmsProvider`) | Основной SMS-шлюз в Узбекистане |
| Оплата | Payme (Merchant API) и Click (SHOP API) | По ТЗ |
| Деплой | Vercel + Neon | Скиллы `deploy-to-vercel` |

## 2. Структура проекта

```
prisma/
  schema.prisma
  migrations/
  seed.ts                 демо-категории, товары, допы, размеры, промокоды, админ
messages/                 ru.json, uz.json, en.json (тексты интерфейса)
DESIGN.md                 токены бренда для shadcn (этап 3)
app/
  [locale]/
    layout.tsx                     шапка, футер, мобильный таб-бар; <html lang> по языку
    page.tsx                     главная
    menu/page.tsx                всё меню: поиск, фильтр, сортировка через searchParams
    menu/[category]/page.tsx     burgers | lavash | fries | snacks | drinks | combo
    product/[slug]/page.tsx      товар
    cart/page.tsx
    checkout/page.tsx
    promotions/page.tsx          акции
    favorites/page.tsx
    contacts/page.tsx
    orders/[token]/page.tsx      отслеживание заказа по секретной ссылке
    login/page.tsx                 телефон -> код
    account/
      page.tsx                     профиль: имя, адреса
      orders/page.tsx              история, повтор заказа
    not-found.tsx, [...rest]/      404 с шапкой и футером
  admin/                           своя корневая раскладка; только роль ADMIN, только русский язык
    page.tsx                       сводка: выручка, заказы, средний чек, популярное, стоп приёма заказов
    orders/, orders/[id]/          очередь заказов (обновляется сама), карточка, смена статуса, отмена
    products/, products/[id]/      товары, стоп-лист; [id]=new — новый товар
    categories/, options/          категории и допы (диалоги)
    customers/                     клиенты и роли
    promocodes/
    settings/                      часы, минимальная сумма, самовывоз, зоны доставки
  api/
    payments/payme/route.ts        JSON-RPC вебхук Payme
    payments/click/prepare/route.ts
    payments/click/complete/route.ts
    orders/[token]/status/route.ts опрос статуса (polling)
    cart/quote/route.ts            пересчёт корзины при каждом изменении
    cron/cleanup/route.ts          ежедневная очистка сессий и кодов (Vercel Cron, CRON_SECRET)
  global-error.tsx                 если упал сам корневой layout
  sitemap.ts, robots.ts
components/
  ui/                   компоненты shadcn
  shop/                 ProductCard, ProductOptions, CartDrawer, CategoryNav, ...
  admin/
server/                 только серверный код (`import "server-only"`)
  db.ts                 Prisma client
  auth.ts               сессии: createSession, destroySession, getUser (роль из БД)
  services/             catalog, pricing, orders, delivery, promo, stats
  payments/             payme.ts, click.ts, общий тип PaymentProvider
  sms.ts                sendSms: Eskiz; без ключей в dev печатает в консоль, в production ошибка
  actions/              Server Actions: тонкие обёртки, проверка прав + Zod + вызов сервиса
lib/
  money.ts              формат и арифметика сумм
  validators/           Zod-схемы (общие для клиента и сервера)
  i18n/                 конфиг next-intl, локализованный текст из БД
stores/
  cart.ts, favorites.ts
proxy.ts                локаль (next-intl); в Next 16 бывший middleware.ts
instrumentation.ts      при старте печатает в лог, какие ключи не заданы
next.config.ts          заголовки безопасности (CSP и др.), домены картинок
vercel.json             расписание cron
e2e/                    Playwright-сценарии (см. «Тесты»)
```

Правило слоёв: страницы и компоненты не ходят в Prisma напрямую. Они вызывают `server/services/*`. Мутации идут через Server Actions, а внешние системы (Payme, Click) обращаются к Route Handlers. Бизнес-логика лежит только в `services`.

## 3. Модель данных (Prisma)

Деньги хранятся как `Int` в **тийинах** (1 сум = 100 тийин). Payme работает в тийинах, Click в сумах: перевод делается только в адаптере Click. Арифметика с плавающей точкой для денег не используется.

Локализованные поля (`name`, `description`) хранятся как `Json` вида `{ ru, uz, en }` и проверяются Zod-схемой `LocalizedText` на каждом входе. Если перевода нет, показывается `ru`.

| Модель | Ключевые поля |
|---|---|
| `User` | id, phone (уникальный, E.164 `+998...`), name, role (`CUSTOMER` / `ADMIN` / `COURIER`), createdAt |
| `Address` | userId, label, street, lat, lng, entrance, floor, apartment, intercom, isDefault |
| `OtpCode` | phone, codeHash, expiresAt, attempts, consumedAt, ip |
| `Category` | slug, name(Json), sortOrder, isActive, image |
| `Product` | slug, categoryId, name(Json), description(Json), image, basePrice, isAvailable, isNew, isPopular, sortOrder, deletedAt |
| `ProductSize` | productId, name(Json), price (полная цена в этом размере), isDefault |
| `OptionGroup` / `Option` | группа допов у товара (min/max выбора); допы: name(Json), price, isAvailable |
| `ComboItem` | comboProductId, productId, quantity (состав комбо) |
| `PromoCode` | code (уникальный, в верхнем регистре), type (`PERCENT` / `FIXED`), value, minOrder, maxUses, usedCount, perUserLimit, startsAt, endsAt, isActive |
| `Promotion` | акции для главной и /promotions: title(Json), image, link, период, isActive |
| `DeliveryZone` | name, radiusKm (от точки ресторана), fee, minOrder, etaMinutes, isActive |
| `Settings` | одна строка: координаты и адрес ресторана, часы работы, freeDeliveryFrom, pickupEnabled |
| `Order` | number (короткий, для людей), userId?, idempotencyKey (уникальный), status, type (`DELIVERY` / `PICKUP`), paymentMethod (`CASH` / `CARD_ON_DELIVERY` / `PAYME` / `CLICK`), paymentStatus, контакт и адрес (снимок на момент заказа), subtotal, discount, deliveryFee, total, promoCodeId?, courierId?, comment |
| `OrderItem` | снимок позиции: productId, name(Json), size, options(Json), unitPrice, quantity, lineTotal |
| `OrderStatusEvent` | orderId, status, createdAt, actorId (история смены статусов) |
| `Payment` | orderId, provider, providerTxId (уникальный), amount, state, createdAt, performedAt, cancelledAt, reason, raw(Json) |

Товары удаляются мягко (`deletedAt`), потому что на них ссылаются старые заказы. Состав заказа хранится снимком, поэтому история не меняется при правке цен.

## 4. Ключевые потоки

### Цены и корзина
- В Zustand хранятся только `{ productId, sizeId, optionIds[], quantity }`. Цены в корзине берутся из каталога для показа и не считаются источником правды.
- `lib/pricing.ts` (чистые функции, тесты рядом) и `server/services/cart.ts` пересчитывают всё по БД: цена размера + допы, × количество, промокод, доставка по зоне. Тот же расчёт вызывается из корзины и оформления (`POST /api/cart/quote` при каждом изменении, промокод — Server Action `quoteCartAction`) и при создании заказа. Автопересчёт сделан обычным запросом, а не Server Action: actions выполняются по очереди, и запрос, вставший в очередь за созданием заказа, уходил бы уже со страницы заказа.
- Недоступный товар или доп в корзине помечается, и оформить заказ с ним нельзя.

### Создание заказа
1. При первой отправке checkout генерирует `idempotencyKey` (UUID) и хранит его в sessionStorage до успешного заказа: повторное нажатие или обрыв сети шлют тот же ключ.
2. Server Action проверяет вход Zod-схемой, пересчитывает сумму, проверяет зону доставки, минимальную сумму, промокод и часы работы.
3. В одной транзакции: создаётся `Order` с `OrderItem`, увеличивается `usedCount` промокода (условный update, чтобы не превысить лимит), пишется `OrderStatusEvent(ACCEPTED)`.
4. Повторный запрос с тем же ключом не создаёт второй заказ, а возвращает уже созданный (уникальный индекс плюс перехват ошибки P2002).
5. Ответ: номер заказа и случайный `trackingToken` (18 байт). Клиент уходит на `/orders/<token>`; ссылка работает без входа, по номеру заказ найти нельзя. Не больше 5 заказов на телефон за 10 минут.
6. Наличные или карта при получении: заказ сразу виден в админке. Payme или Click: заказ ждёт оплаты, клиент уходит на страницу оплаты провайдера.

### Статусы заказа
`ACCEPTED → COOKING → READY_FOR_COURIER → PICKED_UP → ON_THE_WAY → DELIVERED`, отдельно `CANCELLED`. У самовывоза путь короче: `ACCEPTED → COOKING → READY_FOR_PICKUP → DELIVERED` (выдан). Разрешённые переходы описаны одной таблицей в `services/orders.ts`, админка и будущий кабинет курьера вызывают одну функцию `changeOrderStatus(orderId, to, actorId)` (переход только на шаг вперёд или отмена до выезда курьера; при отмене промокод возвращается). Под курьера уже заложены роль `COURIER` и поле `Order.courierId`.

Клиент видит статус на `/orders/[token]` и в кабинете. Страница опрашивает `/api/orders/[token]/status` каждые 15 секунд, пока заказ не завершён, и показывает уведомление при смене статуса. WebSocket не нужен, на Vercel так проще. SMS о смене статуса можно включить настройкой позже.

### Доставка
- Клиент ставит точку на карте (Leaflet, кнопка «Я здесь»), улица подставляется через Nominatim и правится вручную. Сохранённые адреса появятся с входом (этап 7).
- Сервер считает расстояние до ресторана (haversine) и выбирает первую подходящую `DeliveryZone`: стоимость, минимальная сумма, примерное время. Вне всех зон заказ невозможен, клиенту предлагается самовывоз.
- При сумме от `freeDeliveryFrom` доставка бесплатная.

### Авторизация по телефону
- Ввод номера, затем Server Action `requestOtp`: лимиты (1 код в 60 секунд и 5 в час на номер, 20 в час на IP). Код 6 цифр из `crypto.randomInt`, в БД хранится только HMAC-SHA256 с секретом `OTP_SECRET`. Срок жизни 5 минут.
- Проверка (`server/services/otp.ts`): максимум 5 попыток на код (атомарный счётчик), сравнение за постоянное время, после успеха код гасится. Пользователь создаётся при первом входе.
- Сессия (`server/auth.ts`): 32 случайных байта в httpOnly-cookie `lavah_session` (SameSite=Lax, Secure в production, 30 дней), в таблице `Session` только SHA-256 токена. Выход удаляет запись.
- После входа `?next=` принимается только как путь внутри сайта (защита от открытого редиректа).
- SMS: в production работает только Eskiz. Печать кода в консоль сервера включается лишь при `NODE_ENV !== "production"` без ключей Eskiz. Фиксированного кода нет нигде. Текст SMS должен совпадать с шаблоном, одобренным в кабинете Eskiz.
- Корзина и избранное хранятся локально и после входа никуда не переносятся: корзина и так привязана к устройству.

### Кабинет
- История: заказы с `userId` пользователя и прежние гостевые заказы на тот же номер (номер подтверждён кодом).
- Адрес из заказа с доставкой сохраняется в профиль, если такого ещё нет (до 10, первый основной). В checkout имя, телефон и основной адрес подставляются сами.
- «Повторить»: позиции берутся по `OrderItem.sizeId/optionIds` из текущего каталога и цен; недоступные пропускаются с предупреждением. У заказов до этапа 7 допы не сохранены по id, они повторяются без допов.

### Права доступа
- Страницы `/account/*` сами проверяют сессию и отправляют на `/login?next=…`. `proxy.ts` занимается только локалью.
- Админка (`server/admin.ts`): каждая страница вызывает `adminPage()` (гость → вход, не-админ → 404), каждое действие обёрнуто в `adminAction()` → `requireAdmin()`. Роль читается **из БД** через сессию, поэтому отзыв прав работает сразу. Свою роль админ поменять не может.
- Первый администратор: `ADMIN_PHONE` в `.env` и `npm run db:seed`, дальше роли выдаются в разделе «Клиенты».
- Правки каталога и настроек сбрасывают кеш тегами (`updateTag`), сайт видит изменения сразу. Фото загружаются Server Action в Vercel Blob (до 3,5 МБ, JPG/PNG/WebP); без `BLOB_READ_WRITE_TOKEN` вместо загрузки — ссылка с images.unsplash.com.
- Товары удаляются мягко (`deletedAt`), зоны с заказами выключаются вместо удаления, категорию с товарами удалить нельзя. Пользовательские данные (заказы, адреса) всегда фильтруются по `userId` из сессии.

### Оплата
Протоколы сверены с документацией Payme (developer.help.paycom.uz, включая сценарии песочницы) и Click (docs.click.uz, SHOP API).
- Номер заказа (`Order.number`) — это `ac.order_id` у Payme и `merchant_trans_id`/`transaction_param` у Click. Суммы: Payme в тийинах, Click в сумах.
- Оформление с Payme/Click: заказ создаётся с `paymentStatus = PENDING`, клиента сразу отправляем к провайдеру (`server/payments/config.ts → paymentUrl`). Возврат — на страницу заказа; там же кнопка «Оплатить», пока заказ ждёт оплаты. Статус оплаты страница узнаёт опросом, параметры ссылки возврата не используются.
- **Payme** (`server/payments/payme.ts`, `/api/payments/payme`): Basic `Paycom:<ключ кассы>`, иначе -32504. Методы `CheckPerformTransaction`, `CreateTransaction`, `PerformTransaction`, `CancelTransaction`, `CheckTransaction`, `GetStatement`. Одна ожидающая транзакция на заказ (вторая → -31008), заказ блокируется `SELECT … FOR UPDATE`. Таймаут 12 часов → отмена с причиной 4. Оплачен только после `PerformTransaction`. Отмена до оплаты возвращает заказ в «ждёт оплаты», после оплаты → `REFUNDED`; доставленный заказ отменить нельзя (-31007). Повторный вызов с тем же id даёт тот же ответ.
- **Click** (`server/payments/click.ts`, `/api/payments/click/prepare` и `/complete`): подпись md5 по формуле документации, сервис и сумма сверяются с заказом. `merchant_prepare_id`/`merchant_confirm_id` = `Payment.number`. Ошибка списания от Click (error < 0) аннулирует транзакцию и даёт -9. Если заказ отменили, а деньги списаны, Complete отвечает успехом (так требует Click), а админка показывает, что нужен возврат.
- Транзакции — таблица `Payment` (уникальна пара провайдер + id провайдера), их видно в карточке заказа в админке.
- Не сделано: фискальные данные чека (`detail` с кодами ИКПУ) в Payme и Click — нужен код ИКПУ у каждого товара; автоматический возврат денег (делается в кабинете провайдера).

### Подключение касс
- Payme: в кабинете веб-кассы указать Endpoint URL `https://<домен>/api/payments/payme`, поле счёта `order_id`, тип счёта «одноразовый». В `.env`: `PAYME_MERCHANT_ID`, `PAYME_KEY` (для песочницы — TEST_KEY и `PAYME_TEST_MODE="true"`, для боевой кассы — key и `"false"`). Пройти оба сценария песочницы test.paycom.uz.
- Click: в кабинете указать адреса Prepare `https://<домен>/api/payments/click/prepare` и Complete `https://<домен>/api/payments/click/complete`. В `.env`: `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET_KEY`.
- Без ключей способ оплаты скрыт в оформлении и отклоняется сервером.

### Тесты
- `npm test` — unit-тесты чистых функций (`lib/*.test.ts`: цены, доставка, OTP, подписи Payme/Click).
- `npm run test:e2e` — Playwright (`e2e/`, браузер Microsoft Edge из системы). Сам собирает production-версию и запускает её на порту 3100 с тестовыми ключами касс и поддельным Eskiz (`e2e/fake-sms.ts`), реальные кассы и SMS не задействованы. Нужна запущенная БД из `.env` (`npm run db:local` или Neon с данными `db:seed`). Отчёт: `e2e/report/`.
- Сценарии: каталог, поиск, фильтры, размеры и допы, избранное, языки, 404; корзина и промокоды, минимальная сумма; оформление доставки и самовывоза с проверкой сумм в БД, подмена цены в браузере, двойное нажатие; живой статус заказа; вход по SMS-коду и неверный код, кабинет, история, «Повторить», сохранённый адрес, выход; админка (доступ, статусы, отмена, стоп-лист, новый промокод); Payme и Click (переход на кассу, все ошибки протокола, повторы, возврат); телефон (нижнее меню, оформление, отсутствие горизонтальной прокрутки); заголовки безопасности и ежедневная очистка по `CRON_SECRET`.
- Тестовые клиенты — номера `+998 90 000 2xxx`: до и после прогона всё созданное на них удаляется, настройки (часы работы, приём заказов) возвращаются как были. На время прогона ресторан «работает круглосуточно», чтобы тесты не зависели от времени суток.
- Быстрый прогон против уже запущенного dev-сервера: `E2E_BASE_URL=http://localhost:3000 npx playwright test --project=desktop` (тесты касс при этом пропускаются: у dev-сервера нет тестовых ключей).
- SMS-код тест не перехватывает: он знает `OTP_SECRET` и подменяет хеш выданного кода в БД. В приложении фиксированного кода нет.

## 5. Безопасность (чек-лист)
- Секреты только в серверных переменных окружения, без префикса `NEXT_PUBLIC_`.
- Zod на каждом входе: Server Actions, Route Handlers, вебхуки.
- Цены, скидки и доставка считаются только на сервере.
- Идемпотентность заказа и платежей.
- Лимиты на OTP. Вебхуки проверяют подпись или Basic Auth.
- Загрузка фото только для ADMIN: проверка типа и размера, имя файла генерируется сервером.
- Заголовки безопасности в `next.config.ts`: CSP (разрешены только тайлы и геокодер OpenStreetMap, Unsplash, Vercel Blob; оплата — переход на страницу провайдера), HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (геолокация только своему сайту). Скрипты с `unsafe-inline`: nonce сделал бы все страницы динамическими.
- JSON-LD экранирует `<`, чтобы название товара не могло закрыть тег `<script>`.
- Не сделано: лимит запросов на `/api/cart/quote` и `/api/orders/*/status` (только Zod-ограничения размера). При атаках включить Vercel Firewall (rate limiting rules).

## 6. SEO и производительность
- Каталог и товары рендерятся на сервере: ISR с `revalidateTag("catalog")` после правок в админке.
- `generateMetadata` для товаров и категорий, `hreflang` для трёх языков, `sitemap.ts`, `robots.ts`, JSON-LD `Restaurant` и `Product`.
- `next/image` с `remotePatterns` для Unsplash и Vercel Blob.
- Клиентские компоненты только там, где нужна интерактивность: корзина, выбор допов, формы.

## 7. Переменные окружения (`.env.example`)
`DATABASE_URL` (Neon pooled), `DIRECT_URL` (Neon direct, для миграций), `OTP_SECRET`, `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`, `ESKIZ_FROM`, `PAYME_MERCHANT_ID`, `PAYME_KEY`, `PAYME_TEST_MODE`, `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET_KEY`, `BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_PHONE` (кого seed делает администратором).

### Локальная разработка без Neon
`npm run db:local` запускает локальную Prisma Postgres (`prisma dev`, без Docker). Она держит одно соединение, поэтому в `.env` для неё заданы `DATABASE_POOL_MAX="1"` (пул и сборка в один поток) и `SHADOW_DATABASE_URL` на порт 51215 (для `migrate dev`). С Neon обе строки удаляются.

Кеш каталога и настроек: `unstable_cache` с тегами `catalog` и `settings` (`server/services/catalog.ts`, `settings.ts`), запасная перепроверка раз в 5 минут. Правки в админке сбрасывают тег.

## 8. Сознательно не делаем сейчас
- Кабинет курьера: заложены роль, поле и единая функция смены статуса.
- Push-уведомления и WebSocket: вместо них опрос каждые 15 секунд.
- Перевод админки: она только на русском.
- В админке: редактирование состава комбо, групп допов и пагинация списков (показываются последние 100 заказов и клиентов).
- Синхронизация избранного между устройствами: хранится локально.
