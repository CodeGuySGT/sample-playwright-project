import { test, expect } from '../fixtures/contacts-fixtures';
import { SuiteCrmContactsPage } from '../pages/suitecrm-contacts-page';
import { SuiteCrmContactEditPage } from '../pages/suitecrm-contact-edit-page';

/**
 * Tests that depend on a single fixture-injected contact.
 * Serial so create/delete teardown does not race other mutation tests.
 */
test.describe.configure({ mode: 'serial' });
// UI create + navigate is slower than the default 30s budget.
test.setTimeout(90_000);

test.describe('Contacts with injected data', () => {
    test('created contact appears in the list with expected column values', async ({ page, testContact }) => {
        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await contacts.filterByName(testContact.token);

        await contacts.expectContactVisible(testContact.fullName);
        await expect(contacts.cell(testContact.fullName, 'title')).toContainText(testContact.title);
        await expect(contacts.cell(testContact.fullName, 'email1')).toContainText(testContact.email);
        await expect(contacts.cell(testContact.fullName, 'phone_work')).toContainText(testContact.phoneWork);
    });

    test('editing Title updates the list view value', async ({ page, testContact }) => {
        const updatedTitle = 'Senior QA Engineer';
        const edit = new SuiteCrmContactEditPage(page);
        await edit.gotoEdit(testContact.recordId);
        await edit.title.fill(updatedTitle);
        await edit.save();

        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await contacts.filterByName(testContact.token);

        await expect(contacts.cell(testContact.fullName, 'title')).toContainText(updatedTitle);
    });

    test('additional details popup shows the contact mobile number', async ({ page, testContact }) => {
        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await contacts.filterByName(testContact.token);
        await contacts.expectContactVisible(testContact.fullName);

        const dialog = await contacts.openAdditionalDetails(testContact.recordId);
        await expect(dialog).toContainText(testContact.phoneMobile);
    });
});
