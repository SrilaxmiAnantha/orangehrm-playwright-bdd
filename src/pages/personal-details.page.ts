import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import { expect } from '../support/assertions';
import { BasePage } from './base.page';

export type Gender = 'Male' | 'Female';

/** Employee profile > Personal Details. Used by PIM (as admin) and My Info (as the employee). */
export class PersonalDetailsPage extends BasePage {
  readonly employeeNameHeading: Locator;
  readonly firstNameInput: Locator;
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.employeeNameHeading = page.locator('.orangehrm-edit-employee-name');
    this.firstNameInput = page.getByPlaceholder('First Name', { exact: true });
    // The Personal Details form is the first form; the Attachments section below has its own buttons.
    this.saveButton = page.locator('form').first().getByRole('button', { name: 'Save' });
  }

  async open(empNumber: number): Promise<void> {
    await this.page.goto(routes.personalDetails(empNumber));
    await this.waitUntilLoaded();
  }

  /**
   * The form renders empty first and is filled by an API call a moment later.
   * Typing before that would be overwritten, so wait until First Name has a value.
   */
  async waitUntilLoaded(): Promise<void> {
    await expect(this.firstNameInput).not.toHaveValue('');
  }

  /** A profile tab such as "Personal Details" or "Contact Details". */
  tab(name: string): Locator {
    return this.page.locator('.orangehrm-tabs-wrapper').getByRole('link', { name, exact: true });
  }

  /** The input for a text field of the form: "First Name", "Middle Name", "Last Name", "Other Id", ... */
  fieldInput(field: string): Locator {
    // The three name inputs share one label ("Employee Full Name"), so they are found by placeholder.
    if (field === 'First Name' || field === 'Middle Name' || field === 'Last Name') {
      return this.page.getByPlaceholder(field, { exact: true });
    }
    return this.textInput(field);
  }

  genderOption(gender: Gender): Locator {
    return this.page.getByLabel(gender, { exact: true });
  }

  /** Sets one field. "Gender" takes "Male" or "Female"; every other field is a text input. */
  async setField(field: string, value: string): Promise<void> {
    if (field === 'Gender') {
      // The radio input is visually hidden; clicking its label text is what a user does.
      await this.page.getByText(value, { exact: true }).click();
    } else {
      await this.fieldInput(field).fill(value);
    }
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitUntilLoaded();
  }
}
