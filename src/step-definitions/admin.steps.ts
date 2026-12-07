import { Then, When } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { buildSystemUser, fullName, uniqueSuffix, type UserRole } from '../utils/unique-data';

When('I search system users for that username and the role {string}', async function (this: CustomWorld, role: string) {
  await this.pages.systemUsers.open();
  await this.pages.systemUsers.search(this.systemUser().username, role as UserRole);
});

When('I search system users for that username', async function (this: CustomWorld) {
  await this.pages.systemUsers.open();
  await this.pages.systemUsers.search(this.systemUser().username);
});

When('I search system users for a username that does not exist', async function (this: CustomWorld) {
  await this.pages.systemUsers.open();
  await this.pages.systemUsers.search(`no.such.user.${uniqueSuffix()}`);
});

Then('the results show that user with the role {string}', async function (this: CustomWorld, role: string) {
  const row = this.pages.systemUsers.results.row(this.systemUser().username);
  await expect(row).toBeVisible();
  await expect(row).toContainText(role);
  await expect(row).toContainText(fullName(this.employee()));
});

When('I add a system user for that employee with the role {string}', async function (this: CustomWorld, role: string) {
  const user = buildSystemUser(role as UserRole);
  await this.pages.systemUsers.open();
  await this.pages.systemUsers.startAddingUser();
  await this.pages.addSystemUser.createUser(user, this.employee());
  this.data.systemUser = user;
});

When('I delete that system user', async function (this: CustomWorld) {
  const username = this.systemUser().username;
  await this.pages.systemUsers.open();
  await this.pages.systemUsers.search(username);
  await expect(this.pages.systemUsers.results.row(username)).toBeVisible();
  await this.pages.systemUsers.deleteUser(username);
});
