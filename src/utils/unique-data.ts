import employeeDefaults from '../../test-data/employees.json';
import userDefaults from '../../test-data/system-users.json';

export interface EmployeeData {
  firstName: string;
  middleName: string;
  lastName: string;
  employeeId: string;
}

export type UserRole = 'Admin' | 'ESS';
export type UserStatus = 'Enabled' | 'Disabled';

export interface SystemUserData {
  username: string;
  password: string;
  role: UserRole;
  status: UserStatus;
}

/**
 * A short, unique, lowercase suffix such as "mxdgxes3k9q2".
 * Base-36 time keeps it short; the random part avoids clashes between parallel workers.
 */
export function uniqueSuffix(): string {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 6);
  return `${time}${random}`;
}

export function buildEmployee(): EmployeeData {
  const suffix = uniqueSuffix();
  return {
    firstName: `${employeeDefaults.firstNamePrefix}${suffix}`,
    middleName: '',
    lastName: `${employeeDefaults.lastNamePrefix}${suffix}`,
    // OrangeHRM allows at most 10 characters for the Employee Id.
    employeeId: suffix.slice(-10),
  };
}

export function buildSystemUser(role: UserRole = userDefaults.defaultRole as UserRole): SystemUserData {
  const suffix = uniqueSuffix();
  return {
    username: `${userDefaults.usernamePrefix}${suffix}`,
    // Upper case, lower case, digit and symbol: satisfies the OrangeHRM password rules.
    password: `Pw!${suffix}A1`,
    role,
    status: userDefaults.defaultStatus as UserStatus,
  };
}

export function fullName(employee: EmployeeData): string {
  return `${employee.firstName} ${employee.lastName}`;
}
