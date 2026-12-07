import { type DataTable, Then } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';

Then('I see these dashboard widgets:', async function (this: CustomWorld, table: DataTable) {
  for (const row of table.hashes()) {
    await expect(this.pages.dashboard.widget(row.widget)).toBeVisible();
  }
});

Then('the main menu contains:', async function (this: CustomWorld, table: DataTable) {
  for (const row of table.hashes()) {
    await expect(this.pages.sidebar.item(row.item)).toBeVisible();
  }
});
