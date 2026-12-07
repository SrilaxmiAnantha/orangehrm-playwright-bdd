import type { Locator, Page } from 'playwright';
import { routes, urlPatterns } from '../config/routes';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorAlert = page.locator('.oxd-alert-content-text');
  }

  async open(): Promise<void> {
    await this.page.goto(routes.login);
    await this.usernameInput.waitFor();
  }

  /** Submits the form. Empty strings leave a field blank (for validation scenarios). */
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /** Logs in and waits until the dashboard has loaded. */
  async loginSuccessfully(username: string, password: string): Promise<void> {
    await this.open();
    await this.login(username, password);
    await this.page.waitForURL(urlPatterns.dashboard);
  }
}
