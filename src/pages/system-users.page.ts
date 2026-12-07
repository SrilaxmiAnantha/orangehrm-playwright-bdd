import type { Locator, Page } from 'playwright';
import { routes, urlPatterns } from '../config/routes';
import type { UserRole } from '../utils/unique-data';
import { BasePage } from './base.page';
import { ConfirmDialog } from './components/confirm-dialog.component';
import { ResultsTable } from './components/results-table.component';

/** Admin > User Management > Users */
export class SystemUsersPage extends BasePage {
  readonly results: ResultsTable;
  private readonly searchButton: Locator;
  private readonly addButton: Locator;
  private readonly confirmDialog: ConfirmDialog;

  constructor(page: Page) {
    super(page);
    this.results = new ResultsTable(page);
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.addButton = page.getByRole('button', { name: 'Add' });
    this.confirmDialog = new ConfirmDialog(page);
  }

  async open(): Promise<void> {
    await this.page.goto(routes.systemUsers);
    // Wait for the initial list to finish loading, otherwise it can overwrite our search results.
    await this.results.recordsFound.waitFor();
  }

  async search(username: string, role?: UserRole): Promise<void> {
    await this.textInput('Username').fill(username);
    if (role) {
      await this.selectOption('User Role', role);
    }
    await this.searchButton.click();
  }

  async startAddingUser(): Promise<void> {
    await this.addButton.click();
    await this.page.waitForURL(urlPatterns.addSystemUser);
  }

  async deleteUser(username: string): Promise<void> {
    await this.results.clickDelete(username);
    await this.confirmDialog.confirmDelete();
  }
}
