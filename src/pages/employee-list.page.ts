import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import { BasePage } from './base.page';
import { ConfirmDialog } from './components/confirm-dialog.component';
import { ResultsTable } from './components/results-table.component';

/** PIM > Employee List */
export class EmployeeListPage extends BasePage {
  readonly results: ResultsTable;
  private readonly searchButton: Locator;
  private readonly confirmDialog: ConfirmDialog;

  constructor(page: Page) {
    super(page);
    this.results = new ResultsTable(page);
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.confirmDialog = new ConfirmDialog(page);
  }

  async open(): Promise<void> {
    await this.page.goto(routes.employeeList);
    // Wait for the initial list to finish loading, otherwise it can overwrite our search results.
    await this.results.recordsFound.waitFor();
  }

  async searchByName(name: string): Promise<void> {
    await this.textInput('Employee Name').fill(name);
    await this.searchButton.click();
  }

  async deleteEmployee(name: string): Promise<void> {
    await this.results.clickDelete(name);
    await this.confirmDialog.confirmDelete();
  }
}
