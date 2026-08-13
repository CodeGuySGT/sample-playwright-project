import { test as base, expect } from '@playwright/test';
import { SuiteCrmContactEditPage, type ContactInput } from '../pages/suitecrm-contact-edit-page';
import { SuiteCrmContactDetailPage } from '../pages/suitecrm-contact-detail-page';

export interface CreatedContact {
    recordId: string;
    firstName: string;
    lastName: string;
    fullName: string;
    title: string;
    phoneWork: string;
    phoneMobile: string;
    email: string;
    /** Shared unique token used as the last name, for deterministic filtering. */
    token: string;
}

function uniqueToken(): string {
    return `QA${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

function contactData(token: string, firstName: string, suffix: string): ContactInput & { firstName: string } {
    return {
        firstName,
        lastName: token,
        title: 'QA Engineer',
        phoneWork: `555-01${suffix.padStart(2, '0')}`,
        phoneMobile: `555-09${suffix.padStart(2, '0')}`,
        email: `${token.toLowerCase()}.${suffix}@example.test`,
    };
}

async function createContact(page: import('@playwright/test').Page, data: ContactInput & { firstName: string }, token: string): Promise<CreatedContact> {
    const edit = new SuiteCrmContactEditPage(page);
    await edit.gotoNew();
    await edit.fill(data);
    const recordId = await edit.save();
    return {
        recordId,
        firstName: data.firstName,
        lastName: data.lastName,
        fullName: `${data.firstName} ${data.lastName}`,
        title: data.title ?? '',
        phoneWork: data.phoneWork ?? '',
        phoneMobile: data.phoneMobile ?? '',
        email: data.email ?? '',
        token,
    };
}

/**
 * Fixtures that inject predictable Contact test data via the UI and remove it
 * afterward (delete-by-id, idempotent — runs even if the test failed).
 *
 * - `testContact`  : one created contact.
 * - `testContacts` : two created contacts sharing a last-name token, so a single
 *                    basic-search filter surfaces exactly the pair.
 */
export const test = base.extend<{
    testContact: CreatedContact;
    testContacts: CreatedContact[];
}>({
    testContact: async ({ page }, use) => {
        const token = uniqueToken();
        const created = await createContact(page, contactData(token, 'Test', '1'), token);

        await use(created);

        await new SuiteCrmContactDetailPage(page).delete(created.recordId);
    },

    testContacts: async ({ page }, use) => {
        const token = uniqueToken();
        const created: CreatedContact[] = [
            await createContact(page, contactData(token, 'Test1', '1'), token),
            await createContact(page, contactData(token, 'Test2', '2'), token),
        ];

        await use(created);

        const detail = new SuiteCrmContactDetailPage(page);
        for (const c of created) {
            await detail.delete(c.recordId);
        }
    },
});

export { expect };
