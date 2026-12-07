// Personal Details steps, shared by PIM (admin edits an employee) and My Info (employee edits themself).
import { type DataTable, Then, When } from '@cucumber/cucumber';
import type { Gender } from '../pages/personal-details.page';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';

When("I open that employee's personal details", async function (this: CustomWorld) {
  await this.pages.personalDetails.open(this.empNumber());
});

When('I update the personal details:', async function (this: CustomWorld, table: DataTable) {
  await this.pages.personalDetails.waitUntilLoaded();
  for (const row of table.hashes()) {
    await this.pages.personalDetails.setField(row.field, row.value);
  }
  await this.pages.personalDetails.save();
});

Then('after reloading, the personal details show:', async function (this: CustomWorld, table: DataTable) {
  const details = this.pages.personalDetails;
  await details.reload();
  for (const row of table.hashes()) {
    if (row.field === 'Gender') {
      await expect(details.genderOption(row.value as Gender)).toBeChecked();
    } else {
      await expect(details.fieldInput(row.field)).toHaveValue(row.value);
    }
  }
});
