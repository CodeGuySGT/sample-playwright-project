import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Page object for the Contacts list view:
 * index.php?module=Contacts&action=index
 *
 * Locators are based on SuiteCRM's rendered list view, which exposes stable
 * hooks: each value cell carries a `field="<name>"` attribute, rows contain a
 * `input.listview-checkbox[name="mass[]"]`, and the record name links to the
 * DetailView.
 */
export class SuiteCrmContactsPage {
    readonly page: Page;
    readonly url: string;

    readonly listView: Locator;
    readonly rows: Locator;
    readonly createButton: Locator;
    readonly selectAllCheckbox: Locator;

    // Basic ("Quick Filter") search — lives in the #searchDialog modal that is
    // opened by the list view's filter icon.
    readonly filterButton: Locator;
    readonly searchDialog: Locator;
    readonly searchNameInput: Locator;
    readonly myItemsCheckbox: Locator;
    readonly myFavoritesCheckbox: Locator;
    readonly searchSubmit: Locator;
    readonly searchClear: Locator;

    readonly headers: Locator;
    readonly nextPageButton: Locator;
    readonly prevPageButton: Locator;

    // Bulk action menu (revealed once rows are selected).
    readonly bulkActionToggle: Locator;
    readonly bulkEmailAction: Locator;
    readonly bulkMassUpdateAction: Locator;
    readonly bulkDeleteAction: Locator;
    readonly massUpdateForm: Locator;
    readonly massLeadSource: Locator;
    readonly massUpdateButton: Locator;
    readonly composeTo: Locator;

    // Column chooser modal.
    readonly columnChooserButton: Locator;
    readonly chooserDisplayedList: Locator;
    readonly chooserHiddenList: Locator;
    readonly saveColumnsButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.url = '/index.php?module=Contacts&action=index&parentTab=Marketing';

        this.listView = page.locator('table.list.view');
        this.rows = this.listView.locator('tr[class*="ListRowS1"]');
        // The visible "Create Contact" action lives in the sidebar Actions menu.
        this.createButton = page.locator('li.actionmenulinks a[data-action-name="Create"]');
        this.selectAllCheckbox = page.locator('#massall_top');

        this.filterButton = page.locator('a.glyphicon-filter[title="Filter"]').first();
        this.searchDialog = page.locator('#searchDialog');
        this.searchNameInput = page.locator('#search_name_basic');
        this.myItemsCheckbox = page.locator('#current_user_only_basic');
        this.myFavoritesCheckbox = page.locator('#favorites_only_basic');
        this.searchSubmit = page.locator('#search_form_submit');
        this.searchClear = page.locator('#search_form_clear');

        this.headers = this.listView.locator('thead th');
        this.nextPageButton = page.locator('#listViewNextButton_top');
        this.prevPageButton = page.locator('#listViewPrevButton_top');

        // #actionLinkTop is the top select-actions menu; its child anchors carry
        // duplicate ids (top/bottom), so we scope everything under #actionLinkTop.
        this.bulkActionToggle = page.locator('#actionLinkTop a.parent-dropdown-handler').first();
        this.bulkEmailAction = page.locator('#actionLinkTop a.email-link');
        this.bulkMassUpdateAction = page.locator('#massupdate_listview_top');
        this.bulkDeleteAction = page
            .locator('#actionLinkTop a.parent-dropdown-action-handler')
            .filter({ hasText: /^Delete$/ });
        this.massUpdateForm = page.locator('#massupdate_form');
        this.massLeadSource = page.locator('#mass_lead_source');
        this.massUpdateButton = page.locator('#update_button');
        this.composeTo = page.locator('#to_addrs_names');

        this.columnChooserButton = page.locator('a.glyphicon-th-list[title="Column Chooser"]').first();
        this.chooserDisplayedList = page.locator('#columnsFilterList .chooserList.green');
        this.chooserHiddenList = page.locator('#columnsFilterList .chooserList.red');
        this.saveColumnsButton = page.locator('.modal-columns-filter .button.red').first();
    }

    async goto() {
        // SuiteCRM persists the last list filter on the user; always clear it so
        // tests do not inherit a prior run's "No results found" empty state
        // (which also omits table.list.view entirely).
        await this.page.goto(
            `${this.url}&searchFormTab=basic_search&query=true&clear_query=true`,
        );
        await this.page.waitForLoadState('domcontentloaded');
        // Fallback: click the applied-search clear control if still filtered.
        const clearApplied = this.page.locator('.searchAppliedAlert a.glyphicon-remove').first();
        if (await clearApplied.isVisible().catch(() => false)) {
            await clearApplied.click();
            await this.page.waitForLoadState('domcontentloaded');
        }
    }

    /** The <tr> for a contact, located by the name shown in the Name column. */
    row(name: string): Locator {
        return this.listView.locator('tr', {
            has: this.page.locator('td[field="name"] a', { hasText: name }),
        });
    }

    /** The clickable contact-name link that opens the DetailView. */
    contactLink(name: string): Locator {
        return this.listView.locator('td[field="name"] a', { hasText: name });
    }

    /**
     * A specific value cell for a contact.
     * `field` matches SuiteCRM column names: 'title', 'account_name',
     * 'email1', 'phone_work', 'assigned_user_name', 'date_entered'.
     */
    cell(name: string, field: string): Locator {
        return this.row(name).locator(`td[field="${field}"]`);
    }

    async openContact(name: string) {
        await this.contactLink(name).click();
    }

    async selectContact(name: string) {
        await this.row(name).locator('input.listview-checkbox[name="mass[]"]').check();
    }

    async createContact() {
        await this.createButton.click();
    }

    async expectContactVisible(name: string) {
        await expect(this.contactLink(name)).toBeVisible();
    }

    /** Open the Quick Filter modal and wait for the basic search form. */
    async openFilter() {
        await this.filterButton.click();
        await expect(this.searchDialog).toBeVisible();
        // SuiteCRM remembers the last-used tab ("latest"); force Quick Filter so
        // #search_name_basic is present even if Advanced was used previously.
        await this.searchDialog.locator('.nav-tabs a', { hasText: 'Quick Filter' }).first().click();
        await expect(this.searchNameInput).toBeVisible();
    }

    /** Apply the basic Name filter; the list reloads with filtered results. */
    async filterByName(name: string) {
        await this.openFilter();
        await this.searchNameInput.fill(name);
        await this.searchSubmit.click();
        await this.page.waitForLoadState('domcontentloaded');
        // Zero matches render "No results found" without table.list.view.
        await expect(
            this.listView.or(this.page.getByText(/No results found/i)),
        ).toBeVisible();
    }

    /** Clear an applied basic filter and wait for the full list to return. */
    async clearFilter() {
        await this.openFilter();
        await this.searchClear.click();
        // Some SuiteCRM builds only clear the form; ensure we re-submit empty.
        if (await this.searchSubmit.isVisible().catch(() => false)) {
            await this.searchSubmit.click();
        }
        await this.page.waitForLoadState('domcontentloaded');
        await expect(this.listView).toBeVisible();
    }

    /** Visible column header labels, trimmed of whitespace / icon glyphs. */
    async columnLabels(): Promise<string[]> {
        const raw = await this.headers.allInnerTexts();
        return raw
            .map((t) => t.replace(/\s+/g, ' ').trim())
            .filter(Boolean);
    }

    async hasColumn(label: string): Promise<boolean> {
        const labels = await this.columnLabels();
        return labels.some((l) => l === label || l.startsWith(`${label} `));
    }

    /** The sortable header link for a column (e.g. 'Name'). */
    sortHeader(label: string): Locator {
        if (label === 'Name') {
            // Prefer the last_name ORDER_BY hook — text match is brittle (icons / "Account Name").
            return this.listView.locator('thead a.listViewThLinkS1[href*="last_name"]').first();
        }
        const pattern = new RegExp(`^${label}\\b`);
        return this.listView.locator('thead a.listViewThLinkS1').filter({ hasText: pattern }).first();
    }

    async sortBy(label: string) {
        await this.sortHeader(label).click();
        await this.page.waitForLoadState('domcontentloaded');
        await this.page.waitForLoadState('networkidle').catch(() => {});
        await expect(this.listView).toBeVisible();
    }

    /** Ordered list of the contact names currently shown in the Name column. */
    async visibleNames(): Promise<string[]> {
        await expect(this.listView).toBeVisible();
        // SuiteCRM list sorts often trigger a second navigation; wait for settle.
        await this.page.waitForLoadState('networkidle').catch(() => {});
        const raw = await this.listView.locator('td[field="name"] a').allInnerTexts();
        return raw.map((t) => t.trim()).filter(Boolean);
    }

    // --- Row-scoped helpers --------------------------------------------------

    /** The per-row pencil that opens the EditView. */
    editLink(name: string): Locator {
        return this.row(name).locator('a.edit-link, a[title="Edit"]').first();
    }

    /** The first email link in the Email column. */
    anyEmailLink(): Locator {
        return this.listView.locator('td[field="email1"] a').first();
    }

    /** The first telephone link in the list (href^="tel:"). */
    anyPhoneLink(): Locator {
        return this.listView.locator('td a[href^="tel:"]').first();
    }

    // --- Record-id scoped helpers (used for injected data) -------------------

    rowByRecordId(recordId: string): Locator {
        return this.listView.locator(`tr:has(input.listview-checkbox[value="${recordId}"])`);
    }

    checkboxByRecordId(recordId: string): Locator {
        return this.listView.locator(`input.listview-checkbox[value="${recordId}"]`);
    }

    async selectByRecordId(recordId: string) {
        // SuiteCRM hides the native checkbox behind a glyphicon label.
        await this.checkboxByRecordId(recordId).check({ force: true });
    }

    // --- Additional details popup -------------------------------------------

    additionalDetailsIcon(recordId: string): Locator {
        return this.page.locator(`#adspan_${recordId}`);
    }

    /** The jQuery UI dialog opened by the "Additional Details" info icon. */
    additionalDetailsDialog(): Locator {
        return this.page.locator('.ui-dialog', { hasText: 'Additional Details' });
    }

    async openAdditionalDetails(recordId: string): Promise<Locator> {
        await this.additionalDetailsIcon(recordId).click();
        const dialog = this.additionalDetailsDialog();
        await expect(dialog).toBeVisible();
        return dialog;
    }

    // --- Bulk actions --------------------------------------------------------

    async openBulkMenu() {
        await expect(this.bulkActionToggle).toBeVisible();
        await this.bulkActionToggle.click();
    }

    /** Open the Mass Update panel via the bulk menu. */
    async openMassUpdate() {
        await this.openBulkMenu();
        await this.bulkMassUpdateAction.click();
        await expect(this.massUpdateForm).toBeVisible();
    }

    /** Bulk-set Lead Source on the selected records and apply. */
    async massUpdateLeadSource(label: string) {
        await this.openMassUpdate();
        await this.massLeadSource.selectOption({ value: label });
        this.page.once('dialog', (d) => d.accept());
        await this.massUpdateButton.click();
        await this.page.waitForLoadState('domcontentloaded');
        await expect(this.listView).toBeVisible();
    }

    /** Trigger the bulk Email action; the compose modal opens. */
    async openBulkEmail() {
        await this.openBulkMenu();
        await this.bulkEmailAction.click();
        await expect(this.composeTo).toBeVisible();
    }

    /** Trigger the bulk Delete action (confirms the native dialog). */
    async bulkDelete() {
        this.page.once('dialog', (d) => d.accept());
        await this.openBulkMenu();
        await this.bulkDeleteAction.click();
        await this.page.waitForLoadState('domcontentloaded');
        // If the current filter only matched the deleted rows, SuiteCRM shows
        // "No results found" without rendering table.list.view — that is OK.
        await this.page.waitForLoadState('networkidle').catch(() => {});
    }

    // --- Column chooser ------------------------------------------------------

    async openColumnChooser() {
        await this.columnChooserButton.click();
        await expect(this.chooserDisplayedList.locator('li').first()).toBeVisible();
    }

    private chooserItem(list: Locator, label: string): Locator {
        return list.locator('li').filter({ hasText: new RegExp(`^${label}$`) }).first();
    }

    /** Move a column from Hidden to Displayed and save. */
    async addColumn(label: string) {
        await this.moveChooserColumn(label, true);
    }

    /** Move a column from Displayed to Hidden and save. */
    async removeColumn(label: string) {
        await this.moveChooserColumn(label, false);
    }

    /**
     * Relocate a chooser <li> (keeps its data-key) then call columnsFilter.onSaveClick().
     * Playwright dragTo is unreliable against this jQuery UI sortable; save() reads
     * data-key attrs from the green list, so a DOM move is enough.
     *
     * Idempotent: if the column is already in the destination list, closes the
     * chooser without saving. Matches by normalized label or known data-key.
     */
    private async moveChooserColumn(label: string, toDisplayed: boolean) {
        await this.openColumnChooser();
        const result = await this.page.evaluate(
            ({ label: col, toDisplayed: toGreen }) => {
                const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
                const knownKeys: Record<string, string> = {
                    'Date Created': 'DATE_ENTERED',
                    Mobile: 'PHONE_MOBILE',
                    Department: 'DEPARTMENT',
                };
                const green = document.querySelector('#columnsFilterList ul.chooserList.green');
                const red = document.querySelector('#columnsFilterList ul.chooserList.red');
                if (!green || !red) return { status: 'missing-lists' as const };

                const match = (li: Element) => {
                    const text = normalize(li.textContent || '');
                    const key = li.getAttribute('data-key') || '';
                    return text === normalize(col) || key === (knownKeys[col] ?? '');
                };
                const findIn = (list: Element) => [...list.querySelectorAll('li')].find(match);

                const inGreen = findIn(green);
                const inRed = findIn(red);
                if (toGreen && inGreen) return { status: 'already-there' as const };
                if (!toGreen && inRed) return { status: 'already-there' as const };

                const item = toGreen ? inRed : inGreen;
                if (!item) {
                    return {
                        status: 'not-found' as const,
                        green: [...green.querySelectorAll('li')].map((li) => normalize(li.textContent || '')),
                        red: [...red.querySelectorAll('li')].map((li) => normalize(li.textContent || '')),
                    };
                }
                (toGreen ? green : red).appendChild(item);
                return { status: 'moved' as const };
            },
            { label, toDisplayed },
        );

        if (result.status === 'already-there') {
            await this.page.keyboard.press('Escape');
            return;
        }
        expect(
            result.status,
            `chooser item "${label}" not found for move (green=${JSON.stringify(
                'green' in result ? result.green : [],
            )}, red=${JSON.stringify('red' in result ? result.red : [])})`,
        ).toBe('moved');
        await this.saveColumns();
    }

    private async saveColumns() {
        // onSaveClick POSTs then sets document.location.href — wait for that reload.
        await Promise.all([
            this.page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
            this.page.evaluate(() => {
                const cf = (window as unknown as { columnsFilter?: { onSaveClick: () => void } }).columnsFilter;
                if (!cf?.onSaveClick) throw new Error('columnsFilter.onSaveClick is not available');
                cf.onSaveClick();
            }),
        ]);
        await expect(this.listView).toBeVisible();
    }
}
