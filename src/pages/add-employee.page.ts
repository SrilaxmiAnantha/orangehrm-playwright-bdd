import type { Locator, Page } from 'playwright';
import { routes, urlPatterns } from '../config/routes';
import type { EmployeeData } from '../utils/unique-data';
import { BasePage } from './base.page';

export type NamePart = 'First Name' | 'Middle Name' | 'Last Name';

/** PIM > Add Employee */
export class AddEmployeePage extends BasePage {
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.saveButton = page.getByRole('button', { name: 'Save' });
  }

  async open(): Promise<void> {
    await this.page.goto(routes.addEmployee);
    await this.nameInput('First Name').waitFor();
  }

  /** The three name inputs share one label ("Employee Full Name"), so they are found by placeholder. */
  nameInput(part: NamePart): Locator {
    return this.page.getByPlaceholder(part, { exact: true });
  }

  nameError(part: NamePart): Locator {
    return this.page
      .locator('.oxd-input-field-bottom-space')
      .filter({ has: this.nameInput(part) })
      .locator('.oxd-input-field-error-message');
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }

  /** Fills and saves the form, waits for the employee profile page and returns the new empNumber. */
  async addEmployee(employee: EmployeeData): Promise<number> {
    await this.nameInput('First Name').fill(employee.firstName);
    await this.nameInput('Middle Name').fill(employee.middleName);
    await this.nameInput('Last Name').fill(employee.lastName);
    await this.textInput('Employee Id').fill(employee.employeeId);
    await this.save();
    await this.page.waitForURL(urlPatterns.personalDetails);
    const match = this.page.url().match(urlPatterns.personalDetails);
    if (!match) {
      throw new Error(`Unexpected URL after saving an employee: ${this.page.url()}`);
    }
    return Number(match[1]);
  }
}
