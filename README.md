# Toolshop

[![CI](https://github.com/SufferHuj/Toolshop/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/SufferHuj/Toolshop/actions/workflows/ci.yml)
[![Allure Report](https://img.shields.io/badge/Allure-Report-FF6C37)](https://sufferhuj.github.io/Toolshop/)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white)](.github/workflows/ci.yml)

**English** · [Русский](#ru)

Automated tests for the Toolshop demo store (Practice Software Testing, sprint 5). The checkout test creates a cart through the API, places the order in Chromium, then compares the invoice in the UI, the API response, and MariaDB.

**Stack** — TypeScript, Playwright Test, Zod, Faker, mysql2, MariaDB, Docker Compose.

## Test suites

| Suite                                            | What it checks                                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------ |
| [API](tests/api/)                                | Response schemas, access control, catalog search, and cart operations          |
| [UI](tests/ui/)                                  | Sign-in, customer and admin access, filters, and product details               |
| [Database](tests/api/db-persistence.api.spec.ts) | User records and links between invoices, line items, and payments              |
| [E2E](tests/ui/checkout-e2e.ui.spec.ts)          | Checkout and invoice consistency across the UI, API, and database              |
| [Mocked UI](tests/mocked/)                       | Empty results, slow responses, out-of-stock items, and recovery after HTTP 500 |

## Project structure

[Playwright fixtures](src/fixtures/index.ts) provide API clients, page objects, and a MariaDB connection pool per worker. Zod validates API responses and database rows. Before UI tests run, the [setup project](tests/setup/auth.setup.ts) signs in via the API and saves browser state for the customer and admin roles.

```text
Toolshop/
├── docker/                # Angular, Laravel, Nginx, and MariaDB
├── scripts/               # Environment setup and reporting
├── src/
│   ├── api/               # Service clients and response schemas
│   ├── config/            # Environment settings and session files
│   ├── data/              # Test data factories and helpers
│   ├── db/                # Read queries and row schemas
│   ├── fixtures/          # Playwright fixtures and Allure metadata
│   ├── mocks/             # Network interception
│   └── ui/                # Page and component objects
├── tests/                 # Setup, API, UI, and mocked UI tests
└── playwright.config.ts   # Projects, dependencies, and reporters
```

## Quick start

Use Node.js 22.x (22.13 or later) and Docker with Compose. The [local environment](docker/docker-compose.toolshop.yml) uses ports `4200` (UI), `8091` (API), and `3306` (MariaDB). The defaults work without a `.env` file.

**Use a dedicated test database.** If the API returns no products or the catalog check fails, [the startup script](scripts/sut.mjs) rebuilds the database tables and loads sample data.

```bash
git clone https://github.com/SufferHuj/Toolshop.git
cd Toolshop
npm ci
npx playwright install chromium
npm run sut:up
npm run test:smoke
```

## Running tests

Run these commands from the project root with the environment running. The mocked tests intercept selected requests and still use the local application.

```bash
npm test           # Full suite, clearing previous reports first
npm run test:api   # REST API
npm run test:ui    # Chromium, including checkout
npm run test:db    # API and UI tests tagged @db
npm run test:mock  # UI tests with intercepted responses
```

Use `npm run sut:stop` to stop the containers and keep the data.

<details>
<summary>Environment settings and cleanup</summary>

To override connection settings or test accounts, copy [`.env.example`](.env.example) to `.env` and edit the values. [Zod](src/config/env.ts) validates them at startup.

- `npm run sut:status` lists the containers and their status.
- `npm run sut:reset` **drops the tables** and reloads sample data.
- `npm run sut:down` **removes containers and volumes**, including the local database.

</details>

## CI and reports

On pushes and pull requests to `main`, [GitHub Actions](.github/workflows/ci.yml) runs TypeScript checks, ESLint, Prettier, and `npm audit` before starting the full suite in Docker. For failed tests, the [trace reporter](src/reporters/TraceRedactionReporter.ts) keeps action timings and HTTP methods and statuses. It removes request and response data, DOM snapshots, and images from the trace. Separate screenshots and videos are not redacted.

GitHub Actions keeps test artifacts for 14 days. Runs on `main` publish the [Allure report](https://sufferhuj.github.io/Toolshop/) to GitHub Pages.

<details>
<summary>Local reports and code checks</summary>

`npm run check` runs without Docker. After a test run, use `npm run report` to open the Playwright HTML report. To view Allure locally, install Java and run `npx allure-commandline serve allure-results`.

</details>

---

<a name="ru"></a>

[English](#toolshop) · **Русский**

Автотесты учебного интернет-магазина Toolshop (Practice Software Testing, пятый спринт). В сквозном сценарии тест создаёт корзину через API, оформляет заказ в Chromium, а затем сверяет данные счёта в интерфейсе, ответе API и MariaDB.

**Стек** — TypeScript, Playwright Test, Zod, Faker, mysql2, MariaDB, Docker Compose.

## Что проверяется

| Набор                                               | Основные проверки                                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| [API](tests/api/)                                   | Схемы ответов, права доступа, поиск по каталогу и операции с корзиной             |
| [UI](tests/ui/)                                     | Вход, права покупателя и администратора, фильтры и карточки товаров               |
| [База данных](tests/api/db-persistence.api.spec.ts) | Записи пользователей и связи между счетами, позициями заказа и платежами          |
| [E2E](tests/ui/checkout-e2e.ui.spec.ts)             | Оформление заказа и сверка счёта в интерфейсе, API и БД                           |
| [Моки](tests/mocked/)                               | Пустая выдача, задержки, отсутствие товара и восстановление после ошибки HTTP 500 |

## Структура проекта

[Фикстуры Playwright](src/fixtures/index.ts) предоставляют тестам API-клиенты, объекты страниц и пул соединений с MariaDB на каждый рабочий процесс. Zod проверяет ответы API и строки из БД. Перед UI-тестами [проект setup](tests/setup/auth.setup.ts) выполняет вход через API и сохраняет состояние браузера для покупателя и администратора.

```text
Toolshop/
├── docker/                # Angular, Laravel, Nginx и MariaDB
├── scripts/               # Управление стендом и отчётами
├── src/
│   ├── api/               # Клиенты сервисов и схемы ответов
│   ├── config/            # Настройки окружения и файлы сессий
│   ├── data/              # Фабрики тестовых данных и утилиты
│   ├── db/                # Запросы на чтение и схемы строк БД
│   ├── fixtures/          # Фикстуры Playwright и метаданные Allure
│   ├── mocks/             # Перехват сетевых запросов
│   └── ui/                # Объекты страниц и компонентов
├── tests/                 # Подготовка сессий, API, UI и подмена ответов
└── playwright.config.ts   # Проекты, зависимости и настройки отчётов
```

## Быстрый старт

Понадобятся Node.js 22.x (начиная с 22.13) и запущенный Docker с поддержкой Compose. [Локальный стенд](docker/docker-compose.toolshop.yml) использует порты `4200` (UI), `8091` (API) и `3306` (MariaDB). При стандартных настройках файл `.env` не нужен.

**Используйте отдельную тестовую БД.** Если API не вернёт товары или проверка каталога завершится ошибкой, [скрипт запуска](scripts/sut.mjs) пересоздаст таблицы и загрузит тестовые данные.

```bash
git clone https://github.com/SufferHuj/Toolshop.git
cd Toolshop
npm ci
npx playwright install chromium
npm run sut:up
npm run test:smoke
```

## Запуск тестов

Выполняйте команды из корня проекта при запущенном стенде. Тесты с подменой ответов перехватывают отдельные запросы и используют локальное приложение.

```bash
npm test           # Полный прогон с очисткой предыдущих отчётов
npm run test:api   # REST API
npm run test:ui    # Chromium, включая оформление заказа
npm run test:db    # API- и UI-тесты с тегом @db
npm run test:mock  # UI-тесты с перехватом ответов
```

Чтобы остановить контейнеры и сохранить данные, выполните `npm run sut:stop`.

<details>
<summary>Настройки и очистка стенда</summary>

Чтобы изменить параметры подключения или тестовые учётные записи, скопируйте [`.env.example`](.env.example) в `.env` и измените значения. При запуске их проверяет [Zod](src/config/env.ts).

- `npm run sut:status` показывает список контейнеров и их состояние.
- `npm run sut:reset` **удаляет таблицы** и заново загружает тестовые данные.
- `npm run sut:down` **удаляет контейнеры и тома**, включая данные локальной БД.

</details>

## CI и отчёты

При отправке изменений в `main` и для pull request в эту ветку [GitHub Actions](.github/workflows/ci.yml) запускает проверку типов TypeScript, ESLint, Prettier и `npm audit`, затем выполняет полный набор тестов в Docker. При падении теста [обработчик трассировок](src/reporters/TraceRedactionReporter.ts) сохраняет время выполнения действий, HTTP-методы и статусы. Из трассировки удаляются данные запросов и ответов, снимки DOM и изображения. Маскирование не распространяется на отдельные скриншоты и видео.

GitHub Actions хранит артефакты 14 дней. После прогонов в `main` на GitHub Pages публикуется [отчёт Allure](https://sufferhuj.github.io/Toolshop/).

<details>
<summary>Локальные отчёты и проверки кода</summary>

Команду `npm run check` можно выполнить без Docker. После прогона откройте HTML-отчёт Playwright командой `npm run report`. Для локального просмотра Allure установите Java и выполните `npx allure-commandline serve allure-results`.

</details>
