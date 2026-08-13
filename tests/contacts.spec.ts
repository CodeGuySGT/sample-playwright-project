import { test, expect } from '@playwright/test';
import { SuiteCrmContactsPage } from '../pages/suitecrm-contacts-page';

test.describe('Contacts list view', () => {
    let contacts: SuiteCrmContactsPage;

    test.beforeEach(async ({ page }) => {
        contacts = new SuiteCrmContactsPage(page);
        await contacts.goto();
        await expect(contacts.listView).toBeVisible();
    });

    test.describe('list rendering', () => {
        test('renders rows and the expected default columns', async () => {
            expect(await contacts.rows.count()).toBeGreaterThan(0);

            for (const label of ['Name', 'Job Title', 'Account Name', 'Email', 'Office Phone']) {
                expect(await contacts.hasColumn(label)).toBeTruthy();
            }
        });

        test('email column exposes a clickable email link', async () => {
            const emailLink = contacts.anyEmailLink();
            await expect(emailLink).toBeVisible();
            await expect(emailLink).toContainText(/@/);
        });
    });

    test.describe('basic search filter', () => {
        test('Quick Filter exposes the key filter controls', async () => {
            await contacts.openFilter();

            await expect(contacts.searchNameInput).toBeVisible();
            await expect(contacts.myItemsCheckbox).toBeVisible();
            await expect(contacts.searchSubmit).toBeVisible();
            await expect(contacts.searchClear).toBeVisible();
        });

        test('filtering by Name narrows the list to the matching contact', async ({ page }) => {
            const initialCount = await contacts.rows.count();
            expect(initialCount).toBeGreaterThan(0);

            const fullName = (await contacts.rows.first().locator('td[field="name"] a').innerText()).trim();
            // SuiteCRM's basic Name filter matches on the last name token.
            const lastName = fullName.split(/\s+/).pop() ?? fullName;

            await contacts.filterByName(lastName);

            // The search executed and we are still on the Contacts list.
            await expect(page).toHaveURL(/module=Contacts/);

            // Wait for the filtered results to render before counting.
            await contacts.expectContactVisible(fullName);
            const filteredCount = await contacts.rows.count();
            expect(filteredCount).toBeGreaterThan(0);
            expect(filteredCount).toBeLessThanOrEqual(initialCount);
        });

        test('clearing the filter restores the full list', async () => {
            const initialCount = await contacts.rows.count();

            const fullName = (await contacts.rows.first().locator('td[field="name"] a').innerText()).trim();
            const lastName = fullName.split(/\s+/).pop() ?? fullName;
            await contacts.filterByName(lastName);
            expect(await contacts.rows.count()).toBeLessThanOrEqual(initialCount);

            await contacts.clearFilter();
            expect(await contacts.rows.count()).toBe(initialCount);
        });

        test('a non-matching filter yields no rows', async () => {
            await contacts.openFilter();
            await contacts.searchNameInput.fill('Zqxjntyabc123NoSuchContact');
            await contacts.searchSubmit.click();
            await contacts.page.waitForLoadState('domcontentloaded');

            await expect(contacts.rows).toHaveCount(0);
        });
    });

    test.describe('sorting and pagination', () => {
        test('sorting by Name vs Account Name changes row order', async () => {
            test.setTimeout(60_000);
            await contacts.sortBy('Name');
            const byName = await contacts.visibleNames();
            expect(byName.length).toBeGreaterThan(1);

            // SuiteCRM's Name header link hard-codes ASC, so a second Name click
            // is not a reliable DESC toggle — compare two different sort columns.
            await Promise.all([
                contacts.page.waitForLoadState('domcontentloaded'),
                contacts.listView.locator('thead a.listViewThLinkS1[href*="account_name"]').first().click(),
            ]);
            await expect(contacts.listView).toBeVisible();
            const byAccount = await contacts.visibleNames();

            expect(byAccount).not.toEqual(byName);
        });

        test('pagination moves to the next page and back', async () => {
            const firstLead = (await contacts.visibleNames())[0];

            await contacts.nextPageButton.click();
            await contacts.page.waitForLoadState('domcontentloaded');
            const secondLead = (await contacts.visibleNames())[0];
            expect(secondLead).not.toEqual(firstLead);

            await contacts.prevPageButton.click();
            await contacts.page.waitForLoadState('domcontentloaded');
            const backLead = (await contacts.visibleNames())[0];
            // Shared demo data can reshuffle between requests, so don't require the
            // original lead to reappear — only that Previous left the next page.
            expect(backLead).not.toEqual(secondLead);
        });
    });

    test.describe('direct actions', () => {
        test('Create opens the Contact edit view', async ({ page }) => {
            await contacts.createContact();
            await expect(page).toHaveURL(/action=EditView/);
        });

        test('clicking a contact opens its detail view', async ({ page }) => {
            const firstName = (await contacts.rows.first().locator('td[field="name"] a').innerText()).trim();

            await contacts.openContact(firstName);
            await expect(page).toHaveURL(/action=DetailView/);
        });

        test('the row pencil opens the EditView', async ({ page }) => {
            const firstName = (await contacts.rows.first().locator('td[field="name"] a').innerText()).trim();

            await contacts.editLink(firstName).click();
            await expect(page).toHaveURL(/action=EditView/);
        });

        test('a row can be selected via its checkbox', async () => {
            const firstName = (await contacts.rows.first().locator('td[field="name"] a').innerText()).trim();

            await contacts.selectContact(firstName);

            await expect(
                contacts.row(firstName).locator('input.listview-checkbox[name="mass[]"]'),
            ).toBeChecked();
        });
    });
});
