import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import { BasePage } from './base.page';

export class DashboardPage extends BasePage {
  readonly widgetTitles: Locator;

  constructor(page: Page) {
    super(page);
    this.widgetTitles = page.locator('.orangehrm-dashboard-widget-name');
  }

  /** Goes straight to the dashboard URL (used to check that a logged-out user is sent back to login). */
  async open(): Promise<void> {
    await this.page.goto(routes.dashboard);
  }

  widget(title: string): Locator {
    return this.widgetTitles.filter({ hasText: title });
  }
}
