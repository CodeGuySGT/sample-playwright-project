import { test, expect } from '@playwright/test';
import { SuiteCrmContactsPage } from '../pages/suitecrm-contacts-page';

/**
 * Column chooser mutates the shared demo user's saved layout — restore in finally.
 */
test.describe.configure({ mode: 'serial' });

test.describe('Contacts column chooser', () => {
    test('removing Date Created hides the column, then restore brings it back', async ({ page }) => {
        test.setTimeout(90_000);
        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await expect(contacts.listView).toBeVisible();

        const column = 'Date Created';
        // Prior runs (or other demo users) may have left this column hidden.
        if (!(await contacts.hasColumn(column))) {
            await contacts.addColumn(column);
            await contacts.goto();
        }
        expect(await contacts.hasColumn(column)).toBeTruthy();

        try {
            await contacts.removeColumn(column);
            await contacts.goto();
            expect(await contacts.hasColumn(column)).toBeFalsy();
        } finally {
            await contacts.addColumn(column);
            await contacts.goto();
            expect(await contacts.hasColumn(column)).toBeTruthy();
        }
    });
});
