import type { Page } from 'playwright';

export class ConfirmDialog {
  constructor(private readonly page: Page) {}

  async confirmDelete(): Promise<void> {
    await this.page.getByRole('dialog').getByRole('button', { name: 'Yes, Delete' }).click();
  }
}
