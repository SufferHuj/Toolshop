import 'dotenv/config';
import { execSync } from 'node:child_process';

const COMPOSE_FILE = 'docker/docker-compose.toolshop.yml';
const API_URL = process.env.API_URL ?? 'http://localhost:8091';
const UI_URL = process.env.UI_URL ?? 'http://localhost:4200';

const action = process.argv[2] ?? 'up';
const forceSeed = process.argv.includes('--seed');

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

async function waitForHttp(url, label, maxAttempts = 60, delayMs = 3000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        console.log(`[OK] ${label} доступен (${url})`);
        return true;
      }
    } catch {
      // ignore while starting
    }
    console.log(`[${attempt}/${maxAttempts}] Ожидание ${label} (${url})...`);
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error(`Таймаут ожидания ${label} по адресу ${url}`);
}

async function isDatabaseSeeded() {
  try {
    const res = await fetch(`${API_URL}/products`);
    if (!res.ok) return false;
    const body = await res.json();
    return Array.isArray(body?.data) && body.data.length > 0;
  } catch {
    return false;
  }
}

async function main() {
  if (action === 'down') {
    run(`docker compose -f ${COMPOSE_FILE} down -v`);
    return;
  }

  if (action === 'stop') {
    run(`docker compose -f ${COMPOSE_FILE} stop`);
    return;
  }

  if (action === 'reset') {
    run(
      `docker compose -f ${COMPOSE_FILE} exec -T laravel-api php artisan migrate:fresh --seed --force`,
    );
    return;
  }

  if (action === 'status') {
    run(`docker compose -f ${COMPOSE_FILE} ps`);
    return;
  }

  // Default: up
  run(`docker compose -f ${COMPOSE_FILE} up -d --remove-orphans`);
  await waitForHttp(`${API_URL}/status`, 'Toolshop API (/status)', 40, 2000);

  if (forceSeed || !(await isDatabaseSeeded())) {
    console.log('Инициализация и заполнение БД (migrate:fresh --seed --force)...');
    run(
      `docker compose -f ${COMPOSE_FILE} exec -T laravel-api php artisan migrate:fresh --seed --force`,
    );
  } else {
    console.log('[OK] БД уже заполнена тестовыми данными.');
  }

  await waitForHttp(UI_URL, 'Toolshop Angular UI', 60, 3000);
  console.log('\nСтенд Toolshop полностью готов к тестам!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
