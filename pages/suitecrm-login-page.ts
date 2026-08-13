import { expect, type Locator, type Page } from '@playwright/test';

export class SuiteCrmLoginPage {
    readonly page: Page;
    readonly url: string;
    readonly username: string;
    readonly password: string;
    readonly loginButton: Locator;
    readonly usernameInput: Locator;
    readonly passwordInput: Locator;

    constructor(page: Page) {
        this.page = page;
        // Relative to Playwright baseURL / context baseURL (from BASE_URL).
        this.url = '/index.php?module=Users&action=Login';

        const username = process.env.SUITECRM_USERNAME;
        const password = process.env.SUITECRM_PASSWORD;
        if (!username) throw new Error('SUITECRM_USERNAME is not set');
        if (!password) throw new Error('SUITECRM_PASSWORD is not set');
        this.username = username;
        this.password = password;

        this.loginButton = this.page.locator('input[id="bigbutton"]');
        this.usernameInput = this.page.locator('input[id="user_name"]');
        this.passwordInput = this.page.locator('input[id="username_password"]');
    }

    async goto() {
        await this.page.goto(this.url);
    }

    async login() {
        await this.usernameInput.fill(this.username);
        await this.passwordInput.fill(this.password);
        await this.loginButton.click();
        expect(this.page.url()).not.toContain('Login');
    }
}
