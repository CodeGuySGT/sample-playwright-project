import { type Locator, type Page } from '@playwright/test';

/**
 * Page object for the Contact DetailView:
 * index.php?module=Contacts&action=DetailView&record=<id>
 */
export class SuiteCrmContactDetailPage {
    readonly page: Page;
    readonly detailForm: Locator;

    constructor(page: Page) {
        this.page = page;
        this.detailForm = page.locator('#formDetailView');
    }

    async goto(recordId: string) {
        await this.page.goto(`/index.php?module=Contacts&action=DetailView&record=${recordId}`);
    }

    /** True when a real record is loaded (the DetailView form is present). */
    async exists(recordId: string): Promise<boolean> {
        await this.goto(recordId);
        return (await this.detailForm.count()) > 0;
    }

    /**
     * Delete the record by submitting the DetailView form with action=Delete.
     * The form carries SuiteCRM's CSRF token, so this is a reliable, fast
     * teardown that does not depend on the ACTIONS dropdown being open.
     * No-op if the record is already gone.
     */
    async delete(recordId: string) {
        try {
            await this.goto(recordId);
            if ((await this.detailForm.count()) === 0) return;
            await this.page.evaluate(() => {
                const form = document.getElementById('formDetailView') as HTMLFormElement | null;
                if (!form) return;
                (form.elements.namedItem('return_module') as HTMLInputElement).value = 'Contacts';
                (form.elements.namedItem('return_action') as HTMLInputElement).value = 'ListView';
                (form.elements.namedItem('action') as HTMLInputElement).value = 'Delete';
                form.submit();
            });
            await this.page.waitForLoadState('networkidle').catch(() => {});
        } catch {
            // Best-effort teardown — a crashed tab should not mask the test result.
        }
    }
}
