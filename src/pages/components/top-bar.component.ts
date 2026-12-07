import type { Locator, Page } from 'playwright';

export class TopBar {
  /** Module title on the left of the top bar, e.g. "Dashboard" or "PIM". */
  readonly moduleTitle: Locator;
  readonly userName: Locator;
  private readonly userMenu: Locator;

  constructor(private readonly page: Page) {
    this.moduleTitle = page.locator('.oxd-topbar-header-breadcrumb h6').first();
    this.userName = page.locator('.oxd-userdropdown-name');
    this.userMenu = page.locator('.oxd-userdropdown-tab');
  }

  async logout(): Promise<void> {
    await this.userMenu.click();
    await this.page.getByRole('menuitem', { name: 'Logout' }).click();
  }
}
