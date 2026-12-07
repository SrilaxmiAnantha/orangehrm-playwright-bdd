import type { Locator, Page } from 'playwright';

/**
 * Search results used by PIM, Admin and Directory: a "(n) Records Found" label,
 * plus `.oxd-table-card` rows on the PIM and Admin lists.
 */
export class ResultsTable {
  readonly rows: Locator;
  readonly recordsFound: Locator;

  constructor(private readonly page: Page) {
    this.rows = page.locator('.oxd-table-card');
    this.recordsFound = page.locator('.orangehrm-horizontal-padding .oxd-text--span').first();
  }

  /** The row that contains `text`. Our test data is unique, so this matches at most one row. */
  row(text: string): Locator {
    return this.rows.filter({ hasText: text });
  }

  async clickDelete(text: string): Promise<void> {
    await this.row(text).getByRole('button').filter({ has: this.page.locator('.bi-trash') }).click();
  }
}
