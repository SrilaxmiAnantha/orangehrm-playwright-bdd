// Relative URLs. The browser context has `baseURL`, so page.goto(routes.login) works.
export const routes = {
  login: '/web/index.php/auth/login',
  loginValidate: '/web/index.php/auth/validate',
  dashboard: '/web/index.php/dashboard/index',
  employeeList: '/web/index.php/pim/viewEmployeeList',
  addEmployee: '/web/index.php/pim/addEmployee',
  personalDetails: (empNumber: number) => `/web/index.php/pim/viewPersonalDetails/empNumber/${empNumber}`,
  systemUsers: '/web/index.php/admin/viewSystemUsers',
  addSystemUser: '/web/index.php/admin/saveSystemUser',
  directory: '/web/index.php/directory/viewDirectory',
} as const;

// Patterns for page.waitForURL() and expect(page).toHaveURL().
export const urlPatterns = {
  login: /\/auth\/login/,
  dashboard: /\/dashboard\/index/,
  employeeList: /\/pim\/viewEmployeeList/,
  addEmployee: /\/pim\/addEmployee/,
  personalDetails: /\/pim\/viewPersonalDetails\/empNumber\/(\d+)/,
  systemUsers: /\/admin\/viewSystemUsers/,
  addSystemUser: /\/admin\/saveSystemUser/,
  directory: /\/directory\/viewDirectory/,
} as const;
