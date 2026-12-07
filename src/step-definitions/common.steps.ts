// Steps shared by several features: admin login, menu navigation, page title,
// toast messages, result counts and test-data set-up through the API.
import { Given, Then, When } from '@cucumber/cucumber';
import { config } from '../config/env';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { buildEmployee, buildSystemUser } from '../utils/unique-data';

Given('I am logged in as the admin user', async function (this: CustomWorld) {
  await this.pages.login.loginSuccessfully(config.admin.username, config.admin.password);
});

Given('an employee exists', async function (this: CustomWorld) {
  const employee = buildEmployee();
  const api = await this.adminApi();
  const empNumber = await api.createEmployee(employee);
  this.trackEmployee(empNumber);
  this.data.employee = employee;
  this.data.empNumber = empNumber;
});

Given('an employee with an ESS login exists', async function (this: CustomWorld) {
  const employee = buildEmployee();
  const user = buildSystemUser('ESS');
  const api = await this.adminApi();
  const empNumber = await api.createEmployee(employee);
  this.trackEmployee(empNumber);
  await api.createSystemUser(user, empNumber);
  this.data.employee = employee;
  this.data.empNumber = empNumber;
  this.data.systemUser = user;
});

When('I open the {string} menu', async function (this: CustomWorld, menuItem: string) {
  await this.pages.sidebar.open(menuItem);
});

Then('the page title is {string}', async function (this: CustomWorld, title: string) {
  await expect(this.pages.topBar.moduleTitle).toHaveText(title);
});

Then('I see the success message {string}', async function (this: CustomWorld, message: string) {
  await expect(this.pages.toast.withMessage(message)).toBeVisible();
});

Then('the results show {string}', async function (this: CustomWorld, recordsText: string) {
  await expect(this.pages.results.recordsFound).toHaveText(recordsText);
});
