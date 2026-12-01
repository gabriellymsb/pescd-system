// @ts-check
import { defineConfig, devices } from '@playwright/test';

// O front-end (Vite) faz proxy de /api para a API Spring Boot (http://localhost:8082),
// então o navegador enxerga tudo na mesma origem e o cookie de sessão funciona.
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // Cada teste cria os próprios dados (ofertas/alunos com sufixo único) e não
  // depende da ordem de execução, mas o banco é compartilhado: 1 worker no CI.
  fullyParallel: false,
  workers: process.env.CI ? 1 : 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE_URL,
    locale: 'pt-BR',
    // O front formata datas com toLocaleDateString: fixar o fuso evita
    // diferença de um dia entre máquinas locais (UTC-3) e o CI (UTC).
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
