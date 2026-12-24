import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://localhost:4173'

// Testa a versão de produção do site. A API e o Stripe são simulados em e2e/fakeStore.ts.
export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  projects: [
    // Com PLAYWRIGHT_CHANNEL=chrome, usa o Chrome já instalado em vez de baixar o Chromium.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: baseURL,
    timeout: 120_000,
  },
})
