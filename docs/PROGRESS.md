# Трекер прогресса и фактов: `qa-ts-playwright-toolshop`

> Этот файл служит точкой восстановления контекста между фазами разработки и сессиями.

## Статус фаз

- [x] **Фаза 1:** Инфраструктура, Docker-стенд Toolshop v5.0, TypeScript 5 strict, Zod env, ESLint 9, Playwright config, smoke-тесты (UI + API)
- [x] **Фаза 2:** API-слой (`BaseApiClient` + доменные клиенты), `Zod`-контракты (`z.infer`), Faker-фабрики, API-фикстуры и тесты (`CRUD`, `RBAC`, негативные)
- [x] **Фаза 3:** UI-слой (Component Objects + Page Objects), быстрый логин (`storageState` / auth setup), UI и гибридные E2E-тесты
- [x] **Фаза 4:** Слой БД (`mysql2/promise` read-only клиент к MariaDB) + сквозные тесты `API -> UI -> DB`
- [x] **Фаза 5:** Network Interception & Mocking (`page.route`: `500`, пустой каталог, задержки, response patching)
- [x] **Фаза 6:** Отчётность (Allure auto-fixture + очистка артефактов + Trace), GitHub Actions CI и портфолио-`README.md`

---

## Подтверждённые факты о живом стенде (Toolshop Sprint 5)

- **Управление стендом:** `npm run sut:up` / `npm run sut:reset` / `npm run sut:stop` / `npm run sut:down` (`scripts/sut.mjs`)
- **Сервисы и порты:**
  - Angular UI: `http://localhost:4200`
  - Laravel REST API: `http://localhost:8091` (`/status` -> `{"version":"5.0","environment":"local","app_name":"Toolshop"}`)
  - Swagger UI: `http://localhost:8091/api/documentation`
  - MariaDB 10.6: `127.0.0.1:3306` (`DB_NAME=toolshop`, `root` / `root`)
  - Mailpit: SMTP `1025`, Web UI & REST API `http://localhost:8025` (`/api/v1/info`, `/api/v1/messages`)
- **Важные особенности приложения (учтены при ревью архитектуры):**
  1. **JWT TTL = 300 секунд (5 минут):** ответ `POST /users/login` возвращает `{"access_token":"...","token_type":"bearer","expires_in":300}`. При длинных прогонах нельзя полагаться на один вечный токен — фикстуры авторизации должны уметь получать свежий токен или переиспользовать валидный.
  2. **Тестовый атрибут в DOM:** фронтенд использует `data-test="..."` (уже настроено `testIdAttribute: 'data-test'` в `playwright.config.ts`).
  3. **Политика работы с БД:** `ToolshopDbClient` (Фаза 4) делаем строго **read-only** (только `SELECT`-проверки консистентности), а создание тестовых данных выполняем через API + уникальные данные `@faker-js/faker`, чтобы параллельные воркеры (`fullyParallel: true`) не конфликтовали.
  4. **Защита от типичных ошибок TS/Playwright:** в `eslint.config.mjs` включены `@typescript-eslint/no-floating-promises`, `playwright/missing-playwright-await` и запрет `waitForTimeout` (включая `src/ui/**` и `src/fixtures/**`).
  5. **Подтверждённые бизнес-правила и коды API (Фаза 2):**
     - Все ID сущностей — **ULID** (`string`).
     - Дубликат email при `POST /users/register` возвращает **`409 Conflict`**, слабый пароль — **`422 Unprocessable Content`**.
     - `GET /users` защищён RBAC: `customer` -> **`403 Forbidden`**, `admin` -> **`200 OK`**.
     - `GET /invoices/{id}` защищён от BOLA/IDOR: чужой пользователь получает `403`/`404`, а список `GET /invoices` возвращает усечённую проекцию `product` (без `description` и `is_rental`) и без `created_at`.
     - `POST /invoices` сверяет `billing_city` и `billing_country` (2-буквенный ISO, например `AT`) через `GET /postcode-lookup`; при несовпадении возвращает **`422`** по полю `billing_country`.
     - В профиле пользователя есть счётчик `failed_login_attempts` (блокировка аккаунта), поэтому негативные тесты логина выполняются только на одноразовых пользователях фикстуры `registeredCustomer`, не затрагивая сидированный аккаунт.
  6. **Подтверждённые детали Angular UI (Фаза 3):**
     - Токен авторизации хранится в `localStorage['auth-token']`, а активная корзина — в `sessionStorage['cart_id']` и `sessionStorage['cart_quantity']`. Это позволяет `tests/setup/auth.setup.ts` генерировать `storageState` через API за ~50 мс без открытия браузера, а гибридным E2E-тестам — инжектировать изолированную сессию и корзину через `addInitScript`.
     - В фильтрах и поиске каталога Angular 20 отправляет HTTP-метод **`QUERY`** (а не только `GET`) к `/products` и `/products/search` — синхронизация в `FilterSidebarComponent` учитывает оба метода (`GET` | `QUERY`) через `Promise.all([page.waitForResponse(...), action()])` без единого `waitForTimeout`.
     - При попытке `customer` открыть `/admin/dashboard` Angular `AdminAuthGuard` редиректит на `/auth/login`.
     - На Шаге 3 чекаута `<select data-test="country">` использует ISO-коды (`AT`), а ввод `postal_code` + `house_number` + `blur` вызывает `/postcode-lookup` и автозаполняет адрес. На Шаге 4 кнопка `finish` нажимается дважды (сначала `Payment was successful`, затем `#order-confirmation` с номером `INV-...`).
  7. **Подтверждённые детали БД MariaDB и почты (Фаза 4):**
     - Пул соединений `ToolshopDbClient` (`mysql2/promise`) оформлен как **worker-scoped** фикстура (`scope: 'worker'`) с авто-закрытием `pool.end()` и программной защитой только на `SELECT`-запросы (`assertReadOnlyQuery`).
     - Поля `DECIMAL` (`subtotal`, `total`, `unit_price`, `eco_discount_amount`) драйвер `mysql2` возвращает строками (`"28.30"`), поэтому строки БД парсятся через `Zod` (`z.coerce.number()`).
     - В таблице `users` адрес хранится плоскими колонками (`street`, `house_number`, `city`, `state`, `country`, `postal_code`), а пароль — в виде `bcrypt`-хэша (`$2y$...`). Заказы связывают 4 таблицы: `users -> invoices -> invoice_items + payments`.
     - Проверка `POST /users/forgot-password` и регистрации/заказов показала, что в prebuilt-образе Sprint 5 Laravel не отправляет внешние SMTP-письма в `mailpit` (`Messages: 0`), поэтому от искусственных почтовых заглушек отказались в пользу глубокой реляционной верификации в MariaDB.
  8. **Подтверждённые детали Network Mocking (Фаза 5):**
     - Перехват `page.route` должен фильтровать строго по `env.API_URL` origin + pathname (общий glob `**/products**` перехватывает Angular-чанк `products.module-*.js` на `:4200`).
     - Из-за cross-origin (`:4200` -> `:8091`) и HTTP-метода `QUERY` мок-хелперы пропускают `OPTIONS` preflight и выставляют `access-control-allow-origin`, а payload моков валидируется через реальные `Zod`-схемы (`paginatedProductsSchema`, `productDetailSchema`) для защиты от дрейфа моков.

## Сидированные аккаунты

- Admin: `admin@practicesoftwaretesting.com` / `welcome01`
- Customer: `customer@practicesoftwaretesting.com` / `welcome01`
