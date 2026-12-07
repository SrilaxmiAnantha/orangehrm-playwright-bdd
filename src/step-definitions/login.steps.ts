import { type DataTable, Given, Then, When } from '@cucumber/cucumber';
import { config } from '../config/env';
import { urlPatterns } from '../config/routes';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';

Given('I open the login page', async function (this: CustomWorld) {
  await this.pages.login.open();
});

When('I log in with the admin credentials', async function (this: CustomWorld) {
  await this.pages.login.login(config.admin.username, config.admin.password);
});

When('I log in with username {string} and password {string}', async function (this: CustomWorld, username: string, password: string) {
  await this.pages.login.login(username, password);
});

When('I log in as that employee', async function (this: CustomWorld) {
  const user = this.systemUser();
  await this.pages.login.loginSuccessfully(user.username, user.password);
});

Then('I am taken to the dashboard', async function (this: CustomWorld) {
  await expect(this.page).toHaveURL(urlPatterns.dashboard);
});

Then('I see the login page', async function (this: CustomWorld) {
  await expect(this.page).toHaveURL(urlPatterns.login);
  await expect(this.pages.login.loginButton).toBeVisible();
});

Then('I see the login error {string}', async function (this: CustomWorld, message: string) {
  await expect(this.pages.login.errorAlert).toHaveText(message);
});

Then('I see these login validation messages:', async function (this: CustomWorld, table: DataTable) {
  for (const row of table.hashes()) {
    await expect(this.pages.login.fieldError(row.field)).toHaveText(row.message);
  }
});

Then('the login field {string} shows {string}', async function (this: CustomWorld, field: string, message: string) {
  await expect(this.pages.login.fieldError(field)).toHaveText(message);
});
