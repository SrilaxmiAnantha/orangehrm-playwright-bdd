import type { Locator, Page } from 'playwright';
import { urlPatterns } from '../config/routes';
import type { EmployeeData, SystemUserData } from '../utils/unique-data';
import { BasePage } from './base.page';

/** Admin > User Management > Add User */
export class AddSystemUserPage extends BasePage {
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.saveButton = page.getByRole('button', { name: 'Save' });
  }

  async createUser(user: SystemUserData, employee: EmployeeData): Promise<void> {
    await this.selectOption('User Role', user.role);
    await this.chooseSuggestion('Employee Name', employee.firstName, employee.firstName);
    await this.selectOption('Status', user.status);
    await this.textInput('Username').fill(user.username);
    await this.textInput('Password').fill(user.password);
    await this.textInput('Confirm Password').fill(user.password);
    await this.saveButton.click();
    await this.page.waitForURL(urlPatterns.systemUsers);
  }
}
