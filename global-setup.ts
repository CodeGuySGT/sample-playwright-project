import { chromium, type FullConfig, expect } from '@playwright/test';
import { SuiteCrmLoginPage } from './pages/suitecrm-login-page';

async function globalSetup(config: FullConfig) {
    const baseURL = process.env.BASE_URL;
    if (!baseURL) throw new Error('BASE_URL is not set');
    const storageState = config.projects[0].use.storageState;
    if (!storageState || typeof storageState !== 'string') {
      throw new Error('storageState path is not set in playwright.config.ts');
    }
    const browser = await chromium.launch();
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();

    const loginPage = new SuiteCrmLoginPage(page);
    await loginPage.goto();
    await loginPage.login();
    const state = await context.storageState({ path: storageState });
    expect(state).toBeDefined();
    expect(state).toBeTruthy();
    expect(state).toBeInstanceOf(Object);
    expect(state).toHaveProperty('cookies');
    expect(state).toHaveProperty('origins');
    await browser.close();
    console.log('Global setup complete');
}

export default globalSetup;