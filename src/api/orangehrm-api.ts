import { request, type APIRequestContext, type APIResponse } from 'playwright';
import { config } from '../config/env';
import { routes } from '../config/routes';
import type { EmployeeData, SystemUserData } from '../utils/unique-data';

const API = '/web/index.php/api/v2';
const ROLE_IDS = { Admin: 1, ESS: 2 } as const;

/**
 * Talks to the OrangeHRM REST API as the admin user.
 * Used only to ARRANGE test data and CLEAN UP afterwards: the behaviour under test always goes through the UI.
 * It has its own cookie jar, so it stays logged in as admin even when the browser logs in as someone else.
 */
export class OrangeHrmApi {
  private constructor(private readonly context: APIRequestContext) {}

  static async loginAsAdmin(): Promise<OrangeHrmApi> {
    const context = await request.newContext({ baseURL: config.baseUrl, timeout: config.timeouts.navigation });

    // The login form posts a CSRF token that is embedded in the login page HTML.
    const loginPage = await context.get(routes.login);
    const token = (await loginPage.text()).match(/:token="&quot;([^&]+)&quot;"/)?.[1];
    if (!token) {
      throw new Error('API login failed: CSRF token not found on the login page');
    }

    const response = await context.post(routes.loginValidate, {
      form: { _token: token, username: config.admin.username, password: config.admin.password },
    });
    if (!response.url().includes('/dashboard')) {
      throw new Error('API login failed: admin credentials were rejected');
    }
    return new OrangeHrmApi(context);
  }

  /** Creates an employee and returns its empNumber (the id used in URLs). */
  async createEmployee(employee: EmployeeData): Promise<number> {
    const response = await this.context.post(`${API}/pim/employees`, { data: employee });
    await this.ensureOk(response, 'Create employee');
    const body = (await response.json()) as { data: { empNumber: number } };
    return body.data.empNumber;
  }

  async createSystemUser(user: SystemUserData, empNumber: number): Promise<void> {
    const response = await this.context.post(`${API}/admin/users`, {
      data: {
        username: user.username,
        password: user.password,
        status: user.status === 'Enabled',
        userRoleId: ROLE_IDS[user.role],
        empNumber,
      },
    });
    await this.ensureOk(response, 'Create system user');
  }

  /** Deletes an employee. OrangeHRM also deletes the employee's system user. A 404 (already deleted) is fine. */
  async deleteEmployee(empNumber: number): Promise<void> {
    const response = await this.context.delete(`${API}/pim/employees`, { data: { ids: [empNumber] } });
    if (response.status() !== 404) {
      await this.ensureOk(response, 'Delete employee');
    }
  }

  async dispose(): Promise<void> {
    await this.context.dispose();
  }

  private async ensureOk(response: APIResponse, action: string): Promise<void> {
    if (!response.ok()) {
      throw new Error(`${action} failed: HTTP ${response.status()} ${await response.text()}`);
    }
  }
}
