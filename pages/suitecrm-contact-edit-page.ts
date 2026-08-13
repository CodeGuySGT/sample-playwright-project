import { type Locator, type Page } from '@playwright/test';

export interface ContactInput {
    firstName?: string;
    lastName: string;
    title?: string;
    phoneWork?: string;
    phoneMobile?: string;
    email?: string;
    leadSource?: string;
}

/**
 * Page object for the Contact EditView (create / edit form):
 * index.php?module=Contacts&action=EditView[&record=<id>]
 */
export class SuiteCrmContactEditPage {
    readonly page: Page;

    readonly firstName: Locator;
    readonly lastName: Locator;
    readonly title: Locator;
    readonly phoneWork: Locator;
    readonly phoneMobile: Locator;
    readonly email: Locator;
    readonly leadSource: Locator;
    readonly saveButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.firstName = page.locator('#first_name');
        this.lastName = page.locator('#last_name');
        this.title = page.locator('#title');
        this.phoneWork = page.locator('#phone_work');
        this.phoneMobile = page.locator('#phone_mobile');
        this.email = page.locator('#Contacts0emailAddress0');
        this.leadSource = page.locator('#lead_source');
        // #SAVE is rendered twice (header + footer); use the first.
        this.saveButton = page.locator('#SAVE').first();
    }

    async gotoNew() {
        await this.page.goto('/index.php?module=Contacts&action=EditView');
    }

    async gotoEdit(recordId: string) {
        await this.page.goto(`/index.php?module=Contacts&action=EditView&record=${recordId}`);
    }

    async fill(data: ContactInput) {
        if (data.firstName !== undefined) await this.firstName.fill(data.firstName);
        await this.lastName.fill(data.lastName);
        if (data.title !== undefined) await this.title.fill(data.title);
        if (data.phoneWork !== undefined) await this.phoneWork.fill(data.phoneWork);
        if (data.phoneMobile !== undefined) await this.phoneMobile.fill(data.phoneMobile);
        if (data.email !== undefined) await this.email.fill(data.email);
        if (data.leadSource !== undefined) await this.leadSource.selectOption({ label: data.leadSource });
    }

    /** Save the form and return the record id parsed from the resulting DetailView URL. */
    async save(): Promise<string> {
        await this.saveButton.click();
        await this.page.waitForURL(/action=DetailView/, { timeout: 15000 });
        const id = new URL(this.page.url()).searchParams.get('record');
        if (!id) throw new Error('Could not determine record id after save');
        return id;
    }
}
