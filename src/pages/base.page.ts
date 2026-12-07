import type { Locator, Page } from 'playwright';

/**
 * Shared helpers for OrangeHRM forms. Every OrangeHRM field is wrapped in a `.oxd-input-group`
 * that contains a <label>, the control and (after validation) a `.oxd-input-field-error-message`.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** The field wrapper whose label text is exactly `label` ("Password" does not match "Confirm Password"). */
  protected field(label: string): Locator {
    return this.page.locator('.oxd-input-group').filter({ has: this.page.getByText(label, { exact: true }) });
  }

  protected textInput(label: string): Locator {
    return this.field(label).locator('input');
  }

  /** Validation message under a field, for example "Required". */
  fieldError(label: string): Locator {
    return this.field(label).locator('.oxd-input-field-error-message');
  }

  /** OrangeHRM custom dropdown (`.oxd-select-text`), not a native <select>. */
  protected async selectOption(label: string, option: string): Promise<void> {
    await this.field(label).locator('.oxd-select-text').click();
    await this.page.getByRole('listbox').getByRole('option', { name: option, exact: true }).click();
  }

  /** Autocomplete field: type, then pick the suggestion that contains `suggestion`. */
  protected async chooseSuggestion(label: string, text: string, suggestion: string): Promise<void> {
    await this.textInput(label).fill(text);
    await this.page.getByRole('listbox').getByRole('option', { name: suggestion }).first().click();
  }
}
