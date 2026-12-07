import { Then, When } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { uniqueSuffix } from '../utils/unique-data';

When('I search the directory for that employee', async function (this: CustomWorld) {
  await this.pages.directory.open();
  await this.pages.directory.searchFor(this.employee());
});

When('I search the directory by typing a name without choosing a suggestion', async function (this: CustomWorld) {
  await this.pages.directory.open();
  await this.pages.directory.searchByTypedName(`Nobody ${uniqueSuffix()}`);
});

Then('the directory shows a card for that employee', async function (this: CustomWorld) {
  const employee = this.employee();
  const card = this.pages.directory.card(employee.firstName);
  await expect(card).toBeVisible();
  await expect(card).toContainText(employee.lastName);
});

Then('the directory name field shows {string}', async function (this: CustomWorld, message: string) {
  await expect(this.pages.directory.fieldError('Employee Name')).toHaveText(message);
});
