import type { Page } from 'playwright';
import { AddEmployeePage } from './add-employee.page';
import { AddSystemUserPage } from './add-system-user.page';
import { ResultsTable } from './components/results-table.component';
import { SidebarMenu } from './components/sidebar-menu.component';
import { Toast } from './components/toast.component';
import { TopBar } from './components/top-bar.component';
import { DashboardPage } from './dashboard.page';
import { DirectoryPage } from './directory.page';
import { EmployeeListPage } from './employee-list.page';
import { LoginPage } from './login.page';
import { PersonalDetailsPage } from './personal-details.page';
import { SystemUsersPage } from './system-users.page';

/** Every page object and component, built once per scenario for the scenario's page. */
export function createPageObjects(page: Page) {
  return {
    login: new LoginPage(page),
    dashboard: new DashboardPage(page),
    employeeList: new EmployeeListPage(page),
    addEmployee: new AddEmployeePage(page),
    personalDetails: new PersonalDetailsPage(page),
    systemUsers: new SystemUsersPage(page),
    addSystemUser: new AddSystemUserPage(page),
    directory: new DirectoryPage(page),
    sidebar: new SidebarMenu(page),
    topBar: new TopBar(page),
    toast: new Toast(page),
    results: new ResultsTable(page),
  };
}

export type PageObjects = ReturnType<typeof createPageObjects>;
