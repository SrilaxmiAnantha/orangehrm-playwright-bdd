import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { BrowserContext, Page } from 'playwright';
import { OrangeHrmApi } from '../api/orangehrm-api';
import type { PageObjects } from '../pages';
import type { EmployeeData, SystemUserData } from '../utils/unique-data';

/** Data a scenario creates and later steps need (for example the employee's unique name). */
export interface ScenarioData {
  employee?: EmployeeData;
  empNumber?: number;
  systemUser?: SystemUserData;
}

/**
 * Cucumber creates a new World for every scenario, so nothing here leaks between scenarios.
 * Steps reach the browser only through `this.pages`, and share data through `this.data`.
 */
export class CustomWorld extends World {
  context!: BrowserContext;
  page!: Page;
  pages!: PageObjects;
  data: ScenarioData = {};

  private api?: OrangeHrmApi;
  private readonly employeesToDelete: number[] = [];

  constructor(options: IWorldOptions) {
    super(options);
  }

  /** Admin API client, logged in on first use and reused for the rest of the scenario. */
  async adminApi(): Promise<OrangeHrmApi> {
    if (!this.api) {
      this.api = await OrangeHrmApi.loginAsAdmin();
    }
    return this.api;
  }

  employee(): EmployeeData {
    if (!this.data.employee) {
      throw new Error('No employee in scenario data: a previous step must create one');
    }
    return this.data.employee;
  }

  empNumber(): number {
    if (this.data.empNumber === undefined) {
      throw new Error('No empNumber in scenario data: a previous step must create an employee');
    }
    return this.data.empNumber;
  }

  systemUser(): SystemUserData {
    if (!this.data.systemUser) {
      throw new Error('No system user in scenario data: a previous step must create one');
    }
    return this.data.systemUser;
  }

  /** Remember an employee this scenario created, so the After hook deletes it. */
  trackEmployee(empNumber: number): void {
    this.employeesToDelete.push(empNumber);
  }

  /** Deletes the tracked employees (and with them their system users). Never fails the scenario. */
  async cleanUp(): Promise<void> {
    try {
      if (this.employeesToDelete.length > 0) {
        const api = await this.adminApi();
        for (const empNumber of this.employeesToDelete) {
          await api.deleteEmployee(empNumber);
        }
      }
    } catch (error) {
      console.warn(`Clean-up failed: ${String(error)}`);
    } finally {
      await this.api?.dispose();
    }
  }
}

setWorldConstructor(CustomWorld);
