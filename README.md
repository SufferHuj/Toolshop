# Toolshop — QA Automation Framework (TypeScript + Playwright + Zod + MariaDB)

[![CI & Allure Report](https://github.com/SufferHuj/Toolshop/actions/workflows/ci.yml/badge.svg)](https://github.com/SufferHuj/Toolshop/actions/workflows/ci.yml)
[![Allure Report](https://img.shields.io/badge/Allure_Report-GitHub_Pages-FF6C37)](https://sufferhuj.github.io/Toolshop/)

Эталонный фреймворк автоматизации тестирования веб-приложения и микросервисного бэкенда на современном стеке **TypeScript 5 (`strict`) + Playwright Test + Zod v4 + `mysql2` + Allure**, развёрнутый поверх полностью автономного Docker-стенда **Practice Software Testing (Toolshop v5)**.

---

## 1. Технологический стек и инженерные решения

| Слой                       | Инструмент                                                                      | Зачем выбран и какие паттерны демонстрирует                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Язык и типизация**       | **TypeScript 5.8** (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`) | Полный отказ от `any` и `!` (non-null assertions), строгие path-алиасы (`@api/*`, `@ui/*`, `@db/*`, `@fixtures/*`, `@mocks/*`, `@data/*`, `@config/*`). |
| **Test Runner / UI / API** | **`@playwright/test`**                                                          | Единый раннер с 4 проектами (`setup`, `api`, `ui-chromium`, `mocked`), `APIRequestContext`, `storageState`, `page.route` и `mergeTests`.                |
| **Контракты и конфиг**     | **`zod`**                                                                       | Валидация JSON-ответов API и строк БД в рантайме + автоматический вывод TS-типов (`z.infer<>`) + fail-fast проверка `.env` при старте.                  |
| **Слой БД**                | **`mysql2/promise`**                                                            | Строго **read-only** репозиторий к MariaDB (`SELECT`-гард, `multipleStatements: false`) в виде **worker-scoped** фикстуры с авто-закрытием пула.        |
| **Генерация данных**       | **`@faker-js/faker`**                                                           | Фабрики изолированных пользователей и заказов для безопасного параллельного запуска (`fullyParallel: true`) без блокировок общих аккаунтов.             |
| **Качество кода**          | **ESLint 9 (Type-Checked)** + **`eslint-plugin-playwright`** + **Prettier**     | Автоматическая защита от забытых `await` (`@typescript-eslint/no-floating-promises`, `playwright/missing-playwright-await`) и запрет `waitForTimeout`.  |
| **Отчётность и CI**        | **Playwright HTML / Trace + `allure-playwright` v3 + GitHub Actions**           | Авто-разметка тестов метаданными Allure (`epic`, `layer`, `feature`, `severity`) через `{ auto: true }` фикстуру без засорения тест-кейсов.             |

---

## 2. Архитектура фреймворка

```mermaid
flowchart LR
    Specs["Specs (api / ui / mocked)"] --> Fixtures["Merged Fixtures (mergeTests)"]
    Fixtures --> Allure["Allure Auto-Fixture (auto: true)"]
    Fixtures --> UI["UI Layer (Page & Component Objects)"]
    Fixtures --> API["API Layer (BaseApiClient + Domain Clients)"]
    Fixtures --> DB["DB Layer (Worker-Scoped ToolshopDbClient)"]
    Specs --> Mocks["Network Mocks (page.route + Zod)"]
    API --> Schemas["Zod Schemas (Runtime Contracts + Types)"]
    DB --> DbSchemas["Zod DB Row Schemas (DECIMAL / NULL Safe)"]
    UI --> SUT_UI["Docker: Angular 20 UI (:4200)"]
    API --> SUT_API["Docker: Laravel REST API (:8091)"]
    DB --> SUT_DB["Docker: MariaDB 10.6 (:3306)"]
```

### Структура проекта

```text
qa-ts-playwright-toolshop/
├── .github/workflows/ci.yml        # CI: quality-gate -> Docker E2E -> Allure GitHub Pages
├── docker/
│   ├── docker-compose.toolshop.yml # Локальный стенд Toolshop (UI + API + Nginx + MariaDB)
│   └── vhost.conf                  # Multi-arch Nginx FastCGI-конфигурация для Laravel API
├── scripts/
│   ├── sut.mjs                     # Кроссплатформенный оркестратор Docker + seed + health-wait
│   ├── ci-summary.mjs              # Генератор GitHub Step Summary и метаданных Allure
│   └── clean-reports.mjs           # Очистка старых отчётов перед полным прогоном
├── src/
│   ├── config/
│   │   ├── env.ts                  # Fail-fast валидация .env через Zod
│   │   └── auth-paths.ts           # Пути и билдер storageState (.auth/*.json)
│   ├── api/
│   │   ├── clients/                # BaseApiClient (test.step + safeParse) + Auth/Products/Cart/Invoices
│   │   └── schemas/                # Zod-схемы API + generic createPaginatedSchema
│   ├── db/
│   │   ├── db.schemas.ts           # Безопасная коэрсия MySQL DECIMAL и сохранение SQL NULL
│   │   └── ToolshopDbClient.ts     # Read-only пул запросов к MariaDB
│   ├── ui/
│   │   ├── components/             # Header, FilterSidebar (GET/QUERY sync), ProductCard
│   │   └── pages/                  # BasePage (one-shot session inject), Home, Login, ProductDetails, Checkout, Account*
│   ├── mocks/
│   │   └── network.mocks.ts        # Контрактные page.route моки, route.fetch патчинг и Promise-гейт
│   ├── fixtures/
│   │   ├── api.fixtures.ts         # Гостевые клиенты, adminAuthApi и изолированный registeredCustomer
│   │   ├── ui.fixtures.ts          # Инъекция Page Objects
│   │   ├── db.fixtures.ts          # Worker-scoped пул соединений к MariaDB
│   │   ├── allure.fixtures.ts      # Auto-fixture разметки epic / layer / feature / severity
│   │   └── index.ts                # Единый экспорт mergeTests(...) и expect
│   └── data/
│       ├── helpers.ts              # requireFirst<T> и escapeRegExp
│       └── factories/user.factory.ts
├── tests/
│   ├── setup/auth.setup.ts         # Генерация storageState через API за ~150 мс без браузера
│   ├── api/                        # Контракты, CRUD, RBAC (403 vs 200), BOLA/IDOR, MariaDB целостность
│   ├── ui/                         # Поиск/фильтры (UI <-> API), RBAC сессии, сквозной API -> UI -> MariaDB чекаут
│   └── mocked/                     # Пустой каталог, transient 500 + recovery, response patching, in-flight gate
├── playwright.config.ts
├── eslint.config.mjs
└── tsconfig.json
```

---

## 3. Ключевые архитектурные практики (о чём рассказывать на интервью)

1. **API-driven `storageState` за ~150 мс (`tests/setup/auth.setup.ts`):** вместо медленного логина через UI-форму setup-проект получает JWT по HTTP и формирует `localStorage['auth-token']` напрямую.
2. **Гибридный Full-Stack E2E (`API → UI → MariaDB` за ~3.8 сек):** предусловия (регистрация покупателя и наполнение корзины) создаются через API, сессия одноразово инжектируется в браузер через sentinel в `BasePage.injectSession`, заказ проводится через UI-визард, а результат сверяется сразу в **3 слоях**: UI (`/account/invoices`), REST API и 3 связанные таблицы MariaDB (`invoices`, `invoice_items`, `payments`).
3. **Защита от скрытых гонок SPA без единого `waitForTimeout`:**
   - синхронизация фильтров и поиска с Angular 20 (включая новый HTTP-метод `QUERY`) через `Promise.all([page.waitForResponse(...), action()])` + web-first `expect(cardNames).toHaveText(...)`;
   - на чекауте — сверка полей реактивной формы с реальным ответом `/postcode-lookup` до перехода к оплате;
   - в тесте медленной сети — детерминированный **Promise-гейт** (`holdCatalogResponse`) вместо `setTimeout`.
4. **Контрактно-валидируемые гибридные моки (`src/mocks/network.mocks.ts`):** синтетические ответы `page.route` и модифицированные живые ответы `route.fetch()` (поверх локального Docker-стенда) прогоняются через боевые `Zod`-схемы (`paginatedProductsSchema`, `productDetailSchema`), что исключает дрейф моков при эволюции бэкенда.
5. **Безопасность и изоляция данных:**
   - проверка RBAC (`customer` → `403`, `admin` → `200` на `GET /users`) и **BOLA/IDOR** (недоступность чужого инвойса по ULID);
   - проверка в MariaDB, что пароль хранится строго в виде `bcrypt`-хэша (`$2y$...`);
   - негативные тесты логина работают только на одноразовых Faker-аккаунтах, не затрагивая счётчик `failed_login_attempts` сидированных пользователей.

---

## 4. Быстрый старт и команды

Требования: **Node.js 22+** и запущенный **Docker Desktop**.

```bash
# 1. Установка зависимостей и браузера Chromium
npm install
npx playwright install chromium

# 2. Поднятие локального стенда Toolshop в Docker (UI + API + MariaDB) и авто-сидирование
npm run sut:up

# 3. Полный прогон всех 32 тестов (setup + api + mocked + ui-chromium) с предварительной очисткой отчётов
npm test
```

### Полезные скрипты

| Команда                                       | Описание                                                                          |
| --------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run check`                               | Статический контроль качества: `tsc --noEmit` + `eslint .` + `prettier --check .` |
| `npm run test:smoke`                          | Быстрый прогон критического `@smoke`-среза                                        |
| `npm run test:api`                            | Все API, контрактные, RBAC и BOLA-тесты (`--project=api`)                         |
| `npm run test:ui`                             | Все UI и гибридные E2E-тесты (`--project=ui-chromium`)                            |
| `npm run test:db`                             | Сквозные тесты персистентности и реляционной целостности MariaDB (`--grep @db`)   |
| `npm run test:mock`                           | Гибридные тесты устойчивости UI (`route.fulfill` + `route.fetch` поверх стенда)   |
| `npm run report`                              | Открыть HTML-отчёт Playwright (с трейсами при падениях, не требует Java)          |
| `npx allure-commandline serve allure-results` | Сгенерировать и открыть локальный Allure-отчёт (требуется установленная Java 8+)  |
| `npm run clean:reports`                       | Очистить `allure-results`, `playwright-report` и `test-results`                   |
| `npm run sut:reset`                           | Чистый сброс и пополнение остатков товаров (`migrate:fresh --seed --force`)       |
| `npm run sut:stop` / `npm run sut:down`       | Остановить контейнеры / удалить контейнеры и тома стенда                          |

> **Эксплуатационные заметки:**
>
> - При многократных локальных прогонах тесты покупок расходуют `products.stock` в MariaDB (`ProductsApiClient.findFirstInStockProduct()` автоматически обходит следующие страницы каталога, а для полного сброса остатков предусмотрен `npm run sut:reset`).
> - В `ToolshopDbClient` запрет мутаций обеспечен программно (`SELECT`-гард + `multipleStatements: false`); в продакшен-окружениях его дополняют выделенным пользователем БД с правами `GRANT SELECT`.
> - Время жизни JWT стенда (`expires_in: 300`, 5 минут) с большим запасом покрывает весь сьют (~19 сек); при масштабировании до сотен долгих UI-тестов токен выносится в lazy-обновляемую worker-фикстуру с проверкой `exp`.
