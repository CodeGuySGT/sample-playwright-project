import { test, expect } from '../fixtures/contacts-fixtures';
import { SuiteCrmContactsPage } from '../pages/suitecrm-contacts-page';
import { SuiteCrmContactEditPage } from '../pages/suitecrm-contact-edit-page';
import { SuiteCrmContactDetailPage } from '../pages/suitecrm-contact-detail-page';

test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

test.describe('Contacts bulk actions', () => {
    test('bulk Mass Update sets Lead Source on both selected contacts', async ({ page, testContacts }) => {
        const [a, b] = testContacts;
        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await contacts.filterByName(a.token);

        await contacts.selectByRecordId(a.recordId);
        await contacts.selectByRecordId(b.recordId);

        const leadSource = 'Cold Call';
        await contacts.massUpdateLeadSource(leadSource);

        const edit = new SuiteCrmContactEditPage(page);
        for (const c of testContacts) {
            await edit.gotoEdit(c.recordId);
            await expect(edit.leadSource).toHaveValue('Cold Call');
        }
    });

    test('bulk Email opens compose with both recipient addresses', async ({ page, testContacts }) => {
        const [a, b] = testContacts;
        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await contacts.filterByName(a.token);

        await contacts.selectByRecordId(a.recordId);
        await contacts.selectByRecordId(b.recordId);
        await contacts.openBulkEmail();

        const recipients = await contacts.composeTo.inputValue();
        expect(recipients).toContain(a.email);
        expect(recipients).toContain(b.email);
    });

    test('bulk Delete removes both selected contacts', async ({ page, testContacts }) => {
        const [a, b] = testContacts;
        const contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await contacts.filterByName(a.token);

        await contacts.selectByRecordId(a.recordId);
        await contacts.selectByRecordId(b.recordId);
        await contacts.bulkDelete();

        // Filter again — neither contact should appear.
        await contacts.goto();
        await contacts.filterByName(a.token);
        await expect(contacts.rows).toHaveCount(0);

        const detail = new SuiteCrmContactDetailPage(page);
        expect(await detail.exists(a.recordId)).toBeFalsy();
        expect(await detail.exists(b.recordId)).toBeFalsy();
    });
});
