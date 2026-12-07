import type { Locator, Page } from 'playwright';

/** The short notification in the bottom-left corner, e.g. "Success - Successfully Saved". */
export class Toast {
  constructor(private readonly page: Page) {}

  withMessage(message: string): Locator {
    return this.page.locator('.oxd-toast').filter({ hasText: message }).first();
  }
}
