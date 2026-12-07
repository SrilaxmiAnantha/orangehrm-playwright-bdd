import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import type { EmployeeData } from '../utils/unique-data';
import { BasePage } from './base.page';
import { ResultsTable } from './components/results-table.component';

export class DirectoryPage extends BasePage {
  private readonly results: ResultsTable;
  private readonly cards: Locator;
  private readonly searchButton: Locator;

  constructor(page: Page) {
    super(page);
    this.results = new ResultsTable(page);
    this.cards = page.locator('.orangehrm-directory-card');
    this.searchButton = page.getByRole('button', { name: 'Search' });
  }

  async open(): Promise<void> {
    await this.page.goto(routes.directory);
    // Wait for the initial list to finish loading, otherwise it can overwrite our search results.
    await this.results.recordsFound.waitFor();
  }

  card(text: string): Locator {
    return this.cards.filter({ hasText: text });
  }

  /** The Directory only accepts a name picked from the suggestions. */
  async searchFor(employee: EmployeeData): Promise<void> {
    await this.chooseSuggestion('Employee Name', employee.firstName, employee.firstName);
    await this.searchButton.click();
  }

  /** Types a name without picking a suggestion, then searches. */
  async searchByTypedName(name: string): Promise<void> {
    await this.textInput('Employee Name').fill(name);
    await this.searchButton.click();
  }
}
