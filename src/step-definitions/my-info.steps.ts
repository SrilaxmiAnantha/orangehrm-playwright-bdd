import { type DataTable, Then } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { fullName } from '../utils/unique-data';

Then("the top bar shows that employee's name", async function (this: CustomWorld) {
  await expect(this.pages.topBar.userName).toHaveText(fullName(this.employee()));
});

Then('my personal details show my name', async function (this: CustomWorld) {
  const employee = this.employee();
  await expect(this.pages.personalDetails.employeeNameHeading).toHaveText(fullName(employee));
  await expect(this.pages.personalDetails.fieldInput('First Name')).toHaveValue(employee.firstName);
  await expect(this.pages.personalDetails.fieldInput('Last Name')).toHaveValue(employee.lastName);
});

Then('I see these profile tabs:', async function (this: CustomWorld, table: DataTable) {
  for (const row of table.hashes()) {
    await expect(this.pages.personalDetails.tab(row.tab)).toBeVisible();
  }
});
