import type { Locator, Page } from 'playwright';

export class SidebarMenu {
  readonly items: Locator;

  constructor(private readonly page: Page) {
    this.items = page.locator('.oxd-main-menu-item');
  }

  item(name: string): Locator {
    return this.page.locator('.oxd-main-menu').getByRole('link', { name, exact: true });
  }

  async open(name: string): Promise<void> {
    await this.item(name).click();
  }
}
