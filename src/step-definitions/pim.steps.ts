import { type DataTable, Then, When } from '@cucumber/cucumber';
import type { NamePart } from '../pages/add-employee.page';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { buildEmployee, fullName } from '../utils/unique-data';

When('I add a new employee with a unique name', async function (this: CustomWorld) {
  const employee = buildEmployee();
  await this.pages.addEmployee.open();
  const empNumber = await this.pages.addEmployee.addEmployee(employee);
  this.trackEmployee(empNumber);
  this.data.employee = employee;
  this.data.empNumber = empNumber;
});

Then("the profile shows the new employee's name", async function (this: CustomWorld) {
  await expect(this.pages.personalDetails.employeeNameHeading).toHaveText(fullName(this.employee()));
});

When('I search the employee list for that employee', async function (this: CustomWorld) {
  await this.pages.employeeList.open();
  await this.pages.employeeList.searchByName(fullName(this.employee()));
});

Then('the employee appears in the results', async function (this: CustomWorld) {
  const employee = this.employee();
  const row = this.pages.employeeList.results.row(employee.firstName);
  await expect(row).toBeVisible();
  await expect(row).toContainText(employee.lastName);
});

When('I delete that employee from the employee list', async function (this: CustomWorld) {
  const employee = this.employee();
  await this.pages.employeeList.open();
  await this.pages.employeeList.searchByName(fullName(employee));
  await expect(this.pages.employeeList.results.row(employee.firstName)).toBeVisible();
  await this.pages.employeeList.deleteEmployee(employee.firstName);
});

When('I try to save a new employee without a name', async function (this: CustomWorld) {
  await this.pages.addEmployee.open();
  await this.pages.addEmployee.save();
});

Then('the employee name fields show these messages:', async function (this: CustomWorld, table: DataTable) {
  for (const row of table.hashes()) {
    await expect(this.pages.addEmployee.nameError(row.field as NamePart)).toHaveText(row.message);
  }
});
