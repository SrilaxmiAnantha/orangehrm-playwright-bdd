# SPEC - OrangeHRM BDD UI Test Framework (Playwright + Cucumber + TypeScript)

Project folder: `orangehrm-playwright-bdd/` (this file lives in it).
Audience: the builder who creates the project. **Follow this spec literally.** Every file in section 9 must be
created with exactly the content shown. The whole design was built and run against the live demo while writing
this spec (December 2026): `tsc --noEmit` passed, and all 22 scenarios passed both sequentially and with
2 parallel workers. If you change something, you must re-run the acceptance checks in section 10.

Owner profile: a junior QA/automation engineer moving to Python / full-stack roles. The code must stay simple
enough to explain line by line in an interview: no extra libraries, no clever abstractions, no dead code.

Hard rules for the builder:

- Do **not** run `git init` and do not commit anything.
- No real personal data anywhere. The only credentials are the public demo ones (`Admin` / `admin123`, printed
  on the demo login page). Generated test data uses prefixes such as `Qa`, `Bdd`, `qa.user.`.
- Ship `.env.example`. A local `.env` may be created for running, and it is git-ignored. Never commit `.env`.
- Work only inside `orangehrm-playwright-bdd/`. Do not start servers; nothing here needs a local port.
- Reports must never contain the machine's OS user name or host name (the report script sets them explicitly).

---

## 1. Application under test - verified facts

Base URL: `https://opensource-demo.orangehrmlive.com` (OrangeHRM OS 5.9.1). The demo is **shared and reset
periodically**: other people change data at the same time. Consequences, all built into the design:

- Every scenario creates its own uniquely named data and asserts only on that data.
- Every employee a scenario creates is deleted in the `After` hook through the REST API. Deleting an employee
  also deletes that employee's system user (verified), so users never need separate clean-up.
- The site is slow at times: action timeout 30 s, navigation 60 s, `expect` 30 s, step 120 s. No fixed sleeps.

### 1.1 URLs (all relative to the base URL)

| Page                      | URL                                                    |
|---------------------------|--------------------------------------------------------|
| Login                     | `/web/index.php/auth/login`                            |
| Login form POST target    | `/web/index.php/auth/validate`                         |
| Dashboard                 | `/web/index.php/dashboard/index`                       |
| PIM employee list         | `/web/index.php/pim/viewEmployeeList`                  |
| PIM add employee          | `/web/index.php/pim/addEmployee`                       |
| Employee personal details | `/web/index.php/pim/viewPersonalDetails/empNumber/{n}` |
| Admin system users        | `/web/index.php/admin/viewSystemUsers`                 |
| Admin add user            | `/web/index.php/admin/saveSystemUser`                  |
| Directory                 | `/web/index.php/directory/viewDirectory`               |
| My Info                   | same as personal details, for the logged-in user       |

After logout, opening the dashboard URL redirects to the login page.

### 1.2 Locator strategy

OrangeHRM has almost no test ids. Priority order:

1. `getByRole` with an accessible name: buttons (`Login`, `Save`, `Search`, `Add`, `Reset`, `Yes, Delete`),
   sidebar links (`Admin`, `PIM`, `My Info`, ...), user-menu items (`menuitem` `Logout`), dropdown and
   autocomplete items (`listbox` > `option`), the delete confirmation (`dialog`).
2. `getByPlaceholder`: `Username`, `Password` (login), `First Name`, `Middle Name`, `Last Name` (the three
   name inputs share one label, "Employee Full Name"), `Type for hints...` (autocomplete inputs).
3. Label-scoped fields: every field sits in a `.oxd-input-group` that contains its `<label>`. Find the group
   whose label text is **exactly** the label (`getByText(label, { exact: true })`), then the `input`,
   the `.oxd-select-text` (custom dropdown) or the `.oxd-input-field-error-message` (validation text) inside it.
   Exact match matters: "Password" must not match "Confirm Password".
4. Stable `oxd-*` / `orangehrm-*` classes, only where nothing better exists:

| What                                 | Locator                                                         |
|--------------------------------------|-----------------------------------------------------------------|
| Login error ("Invalid credentials")  | `.oxd-alert-content-text`                                       |
| Field validation ("Required", ...)   | `.oxd-input-group` (by label) > `.oxd-input-field-error-message`|
| Add Employee name validation         | `.oxd-input-field-bottom-space` that has the placeholder > `.oxd-input-field-error-message` |
| Sidebar menu                         | `.oxd-main-menu` (links inside), items `.oxd-main-menu-item`    |
| Top bar module title                 | `.oxd-topbar-header-breadcrumb h6` (first)                      |
| Logged-in user name / user menu      | `.oxd-userdropdown-name` / `.oxd-userdropdown-tab`              |
| Toast                                | `.oxd-toast` filtered by text (e.g. "Successfully Updated")     |
| Results count ("(1) Record Found")   | `.orangehrm-horizontal-padding .oxd-text--span` (first)         |
| Result rows (PIM, Admin)             | `.oxd-table-card` filtered by unique text                       |
| Row delete button                    | button in the row that has `.bi-trash`                          |
| Dashboard widget titles              | `.orangehrm-dashboard-widget-name`                              |
| Employee name heading on profile     | `.orangehrm-edit-employee-name`                                 |
| Profile tabs                         | `.orangehrm-tabs-wrapper` > link by name                        |
| Directory cards                      | `.orangehrm-directory-card` filtered by text                    |

### 1.3 Verified texts and behaviour

- Login: empty submit -> "Required" under Username and Password. Wrong credentials -> alert "Invalid credentials";
  the page reloads and the Username field is cleared.
- Admin dashboard widgets: Time at Work, My Actions, Quick Launch, Buzz Latest Posts, Employees on Leave Today,
  Employee Distribution by Sub Unit, Employee Distribution by Location.
- Admin sidebar: Admin, PIM, Leave, Time, Recruitment, My Info, Performance, Dashboard, Directory, Maintenance,
  Claim, Buzz. An ESS user sees Leave, Time, My Info, Performance, Dashboard, Directory, Claim, Buzz.
- Add Employee: empty Save -> "Required" under First Name and Last Name. Employee Id is pre-filled; we overwrite
  it with a unique value (max 10 characters). After Save the app navigates to the personal details page.
- Toasts: "Successfully Saved", "Successfully Updated", "Successfully Deleted", "No Records Found" (info).
  **A toast disappears after a few seconds.** "Successfully Saved" is shown just before a page navigation, so it
  is often gone by the time the next step runs. Therefore the scenarios check the *outcome* after create
  actions and use the toast only for update and delete (no navigation).
- Personal Details: the form renders empty first and is filled by an API call a moment later. Typing before
  that is overwritten. Always wait until First Name has a value (`PersonalDetailsPage.waitUntilLoaded`).
  An ESS user cannot edit Employee Id, Other Id or Driver's License Number (disabled), but can edit Middle Name
  and Gender. Gender radios: click the label text; check with `getByLabel('Female', { exact: true })`.
- Lists (PIM, Admin, Directory): the page loads its initial list asynchronously. If you search before that
  first load finishes, the late initial response overwrites your search results. Each list page's `open()`
  waits for the "Records Found" label before doing anything (this fixed a real flaky failure).
- PIM search: typing "First Last" in Employee Name and clicking Search works without picking a suggestion.
- Directory search: a name **must** be picked from the suggestions; a typed name gives "Invalid" under the field.
- Admin user search: Username text field + "User Role" dropdown (options `Admin`, `ESS`). Rows show
  Username, User Role, Employee Name ("First Last"), Status.
- Add User form fields: User Role, Employee Name (autocomplete), Status (`Enabled`/`Disabled`), Username,
  Password, Confirm Password. After Save it navigates back to the users list.

### 1.4 REST API used for test data (verified)

Used only to arrange data and clean up; the behaviour under test always goes through the UI.
Login: GET the login page, read the CSRF token from `:token="&quot;...&quot;"` in the HTML, POST
`/web/index.php/auth/validate` as a form with `_token`, `username`, `password` (the response ends on the dashboard).
The API context keeps its own cookies, so it stays admin even when the browser logs in as another user.

| Action          | Request                                                                                          |
|-----------------|--------------------------------------------------------------------------------------------------|
| Create employee | `POST /web/index.php/api/v2/pim/employees` `{firstName, middleName, lastName, employeeId}` -> `data.empNumber` |
| Create user     | `POST /web/index.php/api/v2/admin/users` `{username, password, status: true, userRoleId: 2 (ESS) / 1 (Admin), empNumber}` |
| Delete employee | `DELETE /web/index.php/api/v2/pim/employees` `{ids: [empNumber]}`; 404 means already deleted |

---

## 2. Stack and exact versions

Node.js 22 or 24 (developed on Node 24.22, npm 12). Exact versions, pinned (no `^`):

| Package                          | Version   | Why                                                                 |
|----------------------------------|-----------|---------------------------------------------------------------------|
| `@cucumber/cucumber`             | 13.3.0    | Gherkin runner (needs Node 22, 24 or >= 26)                          |
| `playwright`                     | 1.65.2    | Browser automation, library mode (`chromium.launch()`)              |
| `@playwright/test`               | 1.65.2    | Only for its web-first `expect`; the Playwright test runner is NOT used |
| `typescript`                     | 7.0.2     | `npm run typecheck` (`tsc --noEmit`)                                |
| `tsx`                            | 4.23.15   | Loads `.ts` files at run time: `requireModule: ['tsx/cjs']`          |
| `dotenv`                         | 18.0.10   | Reads `.env` (`config({ quiet: true })` hides its log line)          |
| `multiple-cucumber-html-reporter`| 4.7.1     | HTML report (ESM-only, hence the `.mts` report script)               |
| `@types/node`                    | 24.19.4   | Node types                                                          |

Loader decision: the project is CommonJS (`"type": "commonjs"`). Cucumber loads support code with `require`,
and `requireModule: ['tsx/cjs']` makes `require` understand TypeScript. Do **not** use ts-node (it does not
support TypeScript 7). tsx does not type-check, which is why `npm run typecheck` exists and runs first in CI.

TypeScript 7 notes (verified): `moduleResolution: node10` was removed, so the tsconfig uses
`module`/`moduleResolution` `nodenext`. With `nodenext` in a CommonJS package, `.ts` files are CommonJS and
`.mts` files are ES modules. The report script is `scripts/generate-report.mts` because the reporter
package is ESM-only (it has no `require` export).

Install (from inside `orangehrm-playwright-bdd/`):

```bash
npm install
npx playwright install chromium
```

`npm install` reads the pinned versions from `package.json` (section 9). Keep the generated
`package-lock.json`: CI uses `npm ci`. npm 12 may print an "install-scripts" warning for `esbuild` (used by tsx);
it is harmless, tsx works without the script. If tsx ever fails with an esbuild binary error, run
`npm install-scripts approve esbuild` and then `npm rebuild esbuild`.

---

## 3. Folder tree (create exactly this; generated folders in brackets)

```
orangehrm-playwright-bdd/
├── .github/
│   └── workflows/
│       └── bdd.yml
├── features/
│   ├── admin.feature
│   ├── dashboard.feature
│   ├── directory.feature
│   ├── login.feature
│   ├── logout.feature
│   ├── my-info.feature
│   └── pim.feature
├── reports/
│   ├── .gitkeep
│   ├── [json/]          Cucumber JSON, one file per profile
│   ├── [html/]          HTML report (npm run report)
│   ├── [traces/]        Playwright traces of failed scenarios
│   └── [videos/]        .webm per scenario when RECORD_VIDEO=true
├── scripts/
│   ├── clean-reports.mts
│   └── generate-report.mts
├── src/
│   ├── api/
│   │   └── orangehrm-api.ts
│   ├── config/
│   │   ├── env.ts
│   │   └── routes.ts
│   ├── pages/
│   │   ├── components/
│   │   │   ├── confirm-dialog.component.ts
│   │   │   ├── results-table.component.ts
│   │   │   ├── sidebar-menu.component.ts
│   │   │   ├── toast.component.ts
│   │   │   └── top-bar.component.ts
│   │   ├── add-employee.page.ts
│   │   ├── add-system-user.page.ts
│   │   ├── base.page.ts
│   │   ├── dashboard.page.ts
│   │   ├── directory.page.ts
│   │   ├── employee-list.page.ts
│   │   ├── index.ts
│   │   ├── login.page.ts
│   │   ├── personal-details.page.ts
│   │   └── system-users.page.ts
│   ├── step-definitions/
│   │   ├── admin.steps.ts
│   │   ├── common.steps.ts
│   │   ├── dashboard.steps.ts
│   │   ├── directory.steps.ts
│   │   ├── login.steps.ts
│   │   ├── logout.steps.ts
│   │   ├── my-info.steps.ts
│   │   ├── personal-details.steps.ts
│   │   └── pim.steps.ts
│   ├── support/
│   │   ├── assertions.ts
│   │   ├── hooks.ts
│   │   └── world.ts
│   └── utils/
│       ├── file-name.ts
│       └── unique-data.ts
├── test-data/
│   ├── employees.json
│   └── system-users.json
├── .env.example
├── .gitignore
├── cucumber.js
├── package.json
├── [package-lock.json]  generated by npm install, keep it
├── README.md
├── SPEC.md
└── tsconfig.json
```

---

## 4. Architecture

```
features/*.feature        what the business wants (Gherkin)
      |
src/step-definitions/     thin glue: call page objects, assert with expect, read/write this.data
      |                    \
src/pages/                 src/api/orangehrm-api.ts   (arrange data + clean up, as admin, via REST)
  BasePage + page objects + components (all locators live here)
      |
Playwright Page  <--  created per scenario in src/support/hooks.ts
```

### 4.1 CustomWorld (`src/support/world.ts`)

Cucumber builds a **new World object for every scenario**; inside a step `this` is that World.

| Member                     | Purpose                                                                    |
|----------------------------|----------------------------------------------------------------------------|
| `context`, `page`          | Playwright browser context and page for this scenario (set in `Before`)    |
| `pages`                    | every page object and component, built once per scenario by `createPageObjects(page)` |
| `data: ScenarioData`       | what the scenario created: `employee`, `empNumber`, `systemUser`           |
| `employee()`, `empNumber()`, `systemUser()` | typed getters that throw a clear error if a previous step did not set the value |
| `adminApi()`               | lazily logs in an `OrangeHrmApi` client on first use                       |
| `trackEmployee(empNumber)` | remembers an employee to delete after the scenario                         |
| `cleanUp()`                | deletes tracked employees, disposes the API client, never fails the scenario |

How steps share data: a "Given/When" step that creates something stores it in `this.data`
(e.g. `this.data.employee = employee`); later steps read it with `this.employee()`. Nothing is global, so
parallel workers and consecutive scenarios cannot see each other's data.

### 4.2 Hooks (`src/support/hooks.ts`)

| Hook        | Does                                                                                         |
|-------------|----------------------------------------------------------------------------------------------|
| `setDefaultTimeout(120 s)` | step timeout                                                                  |
| `BeforeAll` | launches **one browser per worker process** (`BROWSER`, `HEADLESS`, `SLOW_MO`)               |
| `Before`    | **new browser context per scenario** (baseURL = `BASE_URL`, viewport 1366x768, optional video), default timeouts, starts tracing, creates the page and `this.pages` |
| `After`     | on failure: full-page screenshot attached to the report + trace saved to `reports/traces/<scenario>-<timestamp>.zip`; otherwise tracing is discarded. Closes the context, then (if recording) `video.saveAs('reports/videos/<scenario>-<timestamp>.webm')` and `video.delete()` to remove the random-named temp file. Finally `this.cleanUp()` (in `finally`, so it runs even if evidence capture throws) |
| `AfterAll`  | closes the browser                                                                           |

A video file is only complete after its context is closed, which is why `saveAs` comes after `context.close()`.

### 4.3 Configuration (`src/config/env.ts`)

| Env var          | Default                                     | Notes                                  |
|------------------|---------------------------------------------|----------------------------------------|
| `BASE_URL`       | `https://opensource-demo.orangehrmlive.com` | trailing slash removed                 |
| `ADMIN_USERNAME` | `Admin`                                     | public demo credentials                |
| `ADMIN_PASSWORD` | `admin123`                                  |                                        |
| `BROWSER`        | `chromium`                                  | `chromium`, `firefox`, `webkit`; anything else throws |
| `HEADLESS`       | `true`                                      | only the string `true` (any case) is true |
| `SLOW_MO`        | `0`                                         | must be a number                       |
| `RECORD_VIDEO`   | `false`                                     |                                        |

`CI` (set by GitHub Actions) turns on `retry: 1` in `cucumber.js` and sets the report user to `github-actions`.

### 4.4 Test data (`src/utils/unique-data.ts`, `test-data/*.json`)

`uniqueSuffix()` = base-36 timestamp + 4 random base-36 characters, e.g. `mxdgxes3k9q2`.
`buildEmployee()` -> `{ firstName: 'Qa<suffix>', middleName: '', lastName: 'Bdd<suffix>', employeeId: <last 10 chars> }`.
`buildSystemUser(role)` -> `{ username: 'qa.user.<suffix>', password: 'Pw!<suffix>A1', role, status: 'Enabled' }`.
The prefixes come from `test-data/*.json` (imported with `resolveJsonModule`).

---

## 5. Cucumber profiles and npm scripts

`cucumber.js` profiles (every profile excludes `@wip` and writes its own JSON file):

| Profile      | Tags                          | Output                       | Extra         |
|--------------|-------------------------------|------------------------------|---------------|
| `default`    | `not @wip`                    | `reports/json/all.json`      |               |
| `smoke`      | `@smoke and not @wip`         | `reports/json/smoke.json`    |               |
| `regression` | `@regression and not @wip`    | `reports/json/regression.json` |             |
| `parallel`   | `@regression and not @wip`    | `reports/json/parallel.json` | `parallel: 2` |

| npm script        | Command                              |
|-------------------|--------------------------------------|
| `test`            | `cucumber-js`                        |
| `test:smoke`      | `cucumber-js --profile smoke`        |
| `test:regression` | `cucumber-js --profile regression`   |
| `test:parallel`   | `cucumber-js --profile parallel`     |
| `report`          | `tsx scripts/generate-report.mts`    |
| `typecheck`       | `tsc --noEmit`                       |
| `clean`           | `tsx scripts/clean-reports.mts`      |

`npm run report` merges every JSON file in `reports/json/` into `reports/html/index.html`. Report metadata:
`username`, `hostname` and `device` are set explicitly to `CI ? 'github-actions' : 'local-run'`, both in
`metadata` and in `customData` (the v4 flat key/value object). Without this, the reporter fills them from
`os.userInfo()` / `os.hostname()`. This was checked: the generated report contains neither.

---

## 6. Step-writing conventions

1. **No duplicate steps.** Cucumber ignores the keyword (Given/When/Then) when matching, so
   `Given I am on the login page` and `Then I am on the login page` would clash. Before adding a step, search
   the catalogue in section 7. Each step text exists in exactly one file.
2. **No raw selectors in steps.** Steps never call `page.locator(...)`, `getByRole(...)` etc. They use
   `this.pages.<pageObject>`. The only direct `this.page` use is `expect(this.page).toHaveURL(...)`.
3. **Page objects own locators and actions.** Locators are `readonly` properties or small methods that
   return a `Locator`; actions are `async` methods. Page objects do not assert business rules. The one exception
   is a *sync point*: `PersonalDetailsPage.waitUntilLoaded()` uses `expect` to wait for the form to load.
4. **Assertions live in steps** and use Playwright's web-first `expect` imported from
   `src/support/assertions.ts` (30 s timeout), never directly from `@playwright/test`.
5. **Step functions are `async function (this: CustomWorld, ...)`**, never arrow functions (arrow functions
   have no `this`). Parameters are typed (`{string}` -> `string`). Data tables are `DataTable` and read with
   `table.hashes()` (first row = column names).
6. **Shared steps go in `common.steps.ts`** (login as admin, menu navigation, page title, toast, results count,
   API data set-up). Personal Details steps used by both PIM and My Info go in `personal-details.steps.ts`.
   Everything else goes in the feature's own file.
7. **Data a step creates goes into `this.data`**; later steps read it through `this.employee()`,
   `this.empNumber()`, `this.systemUser()`.
8. **Anything a step creates is cleaned up:** call `this.trackEmployee(empNumber)` right after creating an
   employee (UI or API).
9. **No fixed waits** (`waitForTimeout` is forbidden). Wait on a URL (`waitForURL`), an element (`waitFor`)
   or an assertion.
10. **Business-readable Gherkin:** no CSS, no URLs, no technical words in feature files. Unique values are
    generated in steps, never written in the feature file.

---

## 7. Step catalogue (complete)

| Step text                                                                 | File                        |
|---------------------------------------------------------------------------|-----------------------------|
| `I am logged in as the admin user`                                        | common.steps.ts             |
| `an employee exists`                                                      | common.steps.ts             |
| `an employee with an ESS login exists`                                    | common.steps.ts             |
| `I open the {string} menu`                                                | common.steps.ts             |
| `the page title is {string}`                                              | common.steps.ts             |
| `I see the success message {string}`                                      | common.steps.ts             |
| `the results show {string}`                                               | common.steps.ts             |
| `I open the login page`                                                   | login.steps.ts              |
| `I log in with the admin credentials`                                     | login.steps.ts              |
| `I log in with username {string} and password {string}`                   | login.steps.ts              |
| `I log in as that employee`                                               | login.steps.ts              |
| `I am taken to the dashboard`                                             | login.steps.ts              |
| `I see the login page`                                                    | login.steps.ts              |
| `I see the login error {string}`                                          | login.steps.ts              |
| `I see these login validation messages:` (table: field, message)          | login.steps.ts              |
| `the login field {string} shows {string}`                                 | login.steps.ts              |
| `I see these dashboard widgets:` (table: widget)                          | dashboard.steps.ts          |
| `the main menu contains:` (table: item)                                   | dashboard.steps.ts          |
| `I add a new employee with a unique name`                                 | pim.steps.ts                |
| `the profile shows the new employee's name`                               | pim.steps.ts                |
| `I search the employee list for that employee`                            | pim.steps.ts                |
| `the employee appears in the results`                                     | pim.steps.ts                |
| `I delete that employee from the employee list`                           | pim.steps.ts                |
| `I try to save a new employee without a name`                             | pim.steps.ts                |
| `the employee name fields show these messages:` (table: field, message)   | pim.steps.ts                |
| `I open that employee's personal details`                                 | personal-details.steps.ts   |
| `I update the personal details:` (table: field, value)                    | personal-details.steps.ts   |
| `after reloading, the personal details show:` (table: field, value)       | personal-details.steps.ts   |
| `I search system users for that username and the role {string}`           | admin.steps.ts              |
| `I search system users for that username`                                 | admin.steps.ts              |
| `I search system users for a username that does not exist`                | admin.steps.ts              |
| `the results show that user with the role {string}`                       | admin.steps.ts              |
| `I add a system user for that employee with the role {string}`            | admin.steps.ts              |
| `I delete that system user`                                               | admin.steps.ts              |
| `I search the directory for that employee`                                | directory.steps.ts          |
| `I search the directory by typing a name without choosing a suggestion`   | directory.steps.ts          |
| `the directory shows a card for that employee`                            | directory.steps.ts          |
| `the directory name field shows {string}`                                 | directory.steps.ts          |
| `the top bar shows that employee's name`                                  | my-info.steps.ts            |
| `my personal details show my name`                                        | my-info.steps.ts            |
| `I see these profile tabs:` (table: tab)                                  | my-info.steps.ts            |
| `I log out`                                                               | logout.steps.ts             |
| `I try to open the dashboard directly`                                    | logout.steps.ts             |

Step texts that contain an apostrophe (`employee's`) are written in TypeScript with double quotes.

---

## 8. Features overview

| Feature file        | Tags                 | Scenarios (smoke marked *)                                                                 |
|---------------------|----------------------|--------------------------------------------------------------------------------------------|
| login.feature       | `@login`             | *valid login; invalid credentials outline (3 examples); both fields required (data table); single missing field outline (2 examples) |
| dashboard.feature   | `@dashboard`         | *widgets visible (data table); main menu items (data table)                                |
| pim.feature         | `@pim`               | *add employee + find by name; edit personal details (data tables); delete employee; first/last name required |
| admin.feature       | `@admin`             | *search by username and role; no-match search; add user for a new employee then delete it |
| directory.feature   | `@directory`         | *find an employee; typed name must be picked from suggestions                              |
| my-info.feature     | `@myinfo`            | *employee views own profile (tabs data table); employee updates own details (data tables)  |
| logout.feature      | `@logout`            | *logout from user menu; logged-out user cannot open the dashboard                          |

Totals: 22 scenarios (7 smoke). Every scenario is also `@regression`. Backgrounds: login (open login page),
dashboard / pim / admin / directory / logout (logged in as admin), my-info (an ESS employee is created and logs in).

Why My Info is safe on shared data: it never touches the shared Admin account. Each scenario creates a new
employee with an ESS login through the API, logs in as that employee in the browser, and the employee is
deleted afterwards.

---

## 9. Files (create each with exactly this content)

`reports/.gitkeep` is an empty file. `.env` is created locally by copying `.env.example` and is never committed.

### 9.1 `package.json`

```json
{
  "name": "orangehrm-playwright-bdd",
  "version": "1.0.0",
  "private": true,
  "description": "BDD UI test automation for the OrangeHRM open-source demo with Playwright, Cucumber and TypeScript",
  "type": "commonjs",
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "test": "cucumber-js",
    "test:smoke": "cucumber-js --profile smoke",
    "test:regression": "cucumber-js --profile regression",
    "test:parallel": "cucumber-js --profile parallel",
    "report": "tsx scripts/generate-report.mts",
    "typecheck": "tsc --noEmit",
    "clean": "tsx scripts/clean-reports.mts"
  },
  "devDependencies": {
    "@cucumber/cucumber": "13.3.0",
    "@playwright/test": "1.65.2",
    "@types/node": "24.19.4",
    "dotenv": "18.0.10",
    "multiple-cucumber-html-reporter": "4.7.1",
    "playwright": "1.65.2",
    "tsx": "4.23.15",
    "typescript": "7.0.2"
  }
}
```

### 9.2 `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "types": ["node"],
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts", "scripts/**/*.mts"]
}
```

### 9.3 `cucumber.js`

```js
// Cucumber profiles. Run one with: npx cucumber-js --profile <name>
// Each profile writes its own JSON file, which `npm run report` turns into HTML.

const common = {
  paths: ['features/**/*.feature'],
  requireModule: ['tsx/cjs'],
  require: ['src/support/**/*.ts', 'src/step-definitions/**/*.ts'],
  formatOptions: { snippetInterface: 'async-await' },
  // The demo site is shared and sometimes slow, so CI retries a failed scenario once.
  retry: process.env.CI ? 1 : 0,
};

function profile(name, tags, extra = {}) {
  return {
    ...common,
    tags,
    format: ['progress', `json:reports/json/${name}.json`],
    ...extra,
  };
}

module.exports = {
  default: profile('all', 'not @wip'),
  smoke: profile('smoke', '@smoke and not @wip'),
  regression: profile('regression', '@regression and not @wip'),
  parallel: profile('parallel', '@regression and not @wip', { parallel: 2 }),
};
```

### 9.4 `.gitignore`

```gitignore
node_modules/
.env
reports/*
!reports/.gitkeep
test-results/
*.log
```

### 9.5 `.env.example`

```dotenv
# Copy this file to .env and adjust. .env is git-ignored.

# Application under test (public shared demo)
BASE_URL=https://opensource-demo.orangehrmlive.com

# Public demo credentials, shown on the demo login page
ADMIN_USERNAME=Admin
ADMIN_PASSWORD=admin123

# chromium | firefox | webkit
BROWSER=chromium
# false = watch the browser
HEADLESS=true
# Milliseconds to pause between browser actions (debugging only)
SLOW_MO=0
# true = save one .webm per scenario to reports/videos
RECORD_VIDEO=false
```

### 9.6 `test-data/employees.json`

```json
{
  "firstNamePrefix": "Qa",
  "lastNamePrefix": "Bdd"
}
```

### 9.7 `test-data/system-users.json`

```json
{
  "usernamePrefix": "qa.user.",
  "defaultRole": "ESS",
  "defaultStatus": "Enabled"
}
```

### 9.8 `src/config/env.ts`

```ts
import dotenv from 'dotenv';

// Load .env once, before anything reads process.env. `quiet` hides dotenv's log line.
dotenv.config({ quiet: true });

export type BrowserName = 'chromium' | 'firefox' | 'webkit';

const SUPPORTED_BROWSERS: readonly BrowserName[] = ['chromium', 'firefox', 'webkit'];

function readBrowser(): BrowserName {
  const value = (process.env.BROWSER ?? 'chromium').toLowerCase();
  if (!SUPPORTED_BROWSERS.includes(value as BrowserName)) {
    throw new Error(`Unsupported BROWSER "${value}". Use one of: ${SUPPORTED_BROWSERS.join(', ')}`);
  }
  return value as BrowserName;
}

function readBoolean(name: string, fallback: boolean): boolean {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return fallback;
  }
  return value.toLowerCase() === 'true';
}

function readNumber(name: string, fallback: number): number {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`${name} must be a number, got "${value}"`);
  }
  return parsed;
}

export const config = {
  baseUrl: (process.env.BASE_URL ?? 'https://opensource-demo.orangehrmlive.com').replace(/\/+$/, ''),
  browser: readBrowser(),
  headless: readBoolean('HEADLESS', true),
  slowMo: readNumber('SLOW_MO', 0),
  recordVideo: readBoolean('RECORD_VIDEO', false),
  admin: {
    username: process.env.ADMIN_USERNAME ?? 'Admin',
    password: process.env.ADMIN_PASSWORD ?? 'admin123',
  },
  // Generous timeouts: the public demo is shared and can be slow.
  timeouts: {
    step: 120_000,
    action: 30_000,
    navigation: 60_000,
    expect: 30_000,
  },
} as const;
```

### 9.9 `src/config/routes.ts`

```ts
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
```

### 9.10 `src/utils/unique-data.ts`

```ts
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
```

### 9.11 `src/utils/file-name.ts`

```ts
/** Turns a scenario name into a safe, readable file name: "Add a new employee" -> "add-a-new-employee". */
export function toFileName(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
```

### 9.12 `src/api/orangehrm-api.ts`

```ts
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
```

### 9.13 `src/support/assertions.ts`

```ts
import { expect as baseExpect } from '@playwright/test';
import { config } from '../config/env';

// Playwright's web-first assertions (they retry until the timeout), with a longer timeout for the slow demo.
// Import `expect` from this file, never directly from '@playwright/test'.
export const expect = baseExpect.configure({ timeout: config.timeouts.expect });
```

### 9.14 `src/pages/base.page.ts`

```ts
import type { Locator, Page } from 'playwright';

/**
 * Shared helpers for OrangeHRM forms. Every OrangeHRM field is wrapped in a `.oxd-input-group`
 * that contains a <label>, the control and (after validation) a `.oxd-input-field-error-message`.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** The field wrapper whose label text is exactly `label` ("Password" does not match "Confirm Password"). */
  protected field(label: string): Locator {
    return this.page.locator('.oxd-input-group').filter({ has: this.page.getByText(label, { exact: true }) });
  }

  protected textInput(label: string): Locator {
    return this.field(label).locator('input');
  }

  /** Validation message under a field, for example "Required". */
  fieldError(label: string): Locator {
    return this.field(label).locator('.oxd-input-field-error-message');
  }

  /** OrangeHRM custom dropdown (`.oxd-select-text`), not a native <select>. */
  protected async selectOption(label: string, option: string): Promise<void> {
    await this.field(label).locator('.oxd-select-text').click();
    await this.page.getByRole('listbox').getByRole('option', { name: option, exact: true }).click();
  }

  /** Autocomplete field: type, then pick the suggestion that contains `suggestion`. */
  protected async chooseSuggestion(label: string, text: string, suggestion: string): Promise<void> {
    await this.textInput(label).fill(text);
    await this.page.getByRole('listbox').getByRole('option', { name: suggestion }).first().click();
  }
}
```

### 9.15 `src/pages/components/sidebar-menu.component.ts`

```ts
import type { Locator, Page } from 'playwright';

export class SidebarMenu {
  readonly items: Locator;

  constructor(private readonly page: Page) {
    this.items = page.locator('.oxd-main-menu-item');
  }

  item(name: string): Locator {
    return this.page.locator('.oxd-main-menu').getByRole('link', { name, exact: true });
  }

  async open(name: string): Promise<void> {
    await this.item(name).click();
  }
}
```

### 9.16 `src/pages/components/top-bar.component.ts`

```ts
import type { Locator, Page } from 'playwright';

export class TopBar {
  /** Module title on the left of the top bar, e.g. "Dashboard" or "PIM". */
  readonly moduleTitle: Locator;
  readonly userName: Locator;
  private readonly userMenu: Locator;

  constructor(private readonly page: Page) {
    this.moduleTitle = page.locator('.oxd-topbar-header-breadcrumb h6').first();
    this.userName = page.locator('.oxd-userdropdown-name');
    this.userMenu = page.locator('.oxd-userdropdown-tab');
  }

  async logout(): Promise<void> {
    await this.userMenu.click();
    await this.page.getByRole('menuitem', { name: 'Logout' }).click();
  }
}
```

### 9.17 `src/pages/components/toast.component.ts`

```ts
import type { Locator, Page } from 'playwright';

/** The short notification in the bottom-left corner, e.g. "Success - Successfully Saved". */
export class Toast {
  constructor(private readonly page: Page) {}

  withMessage(message: string): Locator {
    return this.page.locator('.oxd-toast').filter({ hasText: message }).first();
  }
}
```

### 9.18 `src/pages/components/confirm-dialog.component.ts`

```ts
import type { Page } from 'playwright';

export class ConfirmDialog {
  constructor(private readonly page: Page) {}

  async confirmDelete(): Promise<void> {
    await this.page.getByRole('dialog').getByRole('button', { name: 'Yes, Delete' }).click();
  }
}
```

### 9.19 `src/pages/components/results-table.component.ts`

```ts
import type { Locator, Page } from 'playwright';

/**
 * Search results used by PIM, Admin and Directory: a "(n) Records Found" label,
 * plus `.oxd-table-card` rows on the PIM and Admin lists.
 */
export class ResultsTable {
  readonly rows: Locator;
  readonly recordsFound: Locator;

  constructor(private readonly page: Page) {
    this.rows = page.locator('.oxd-table-card');
    this.recordsFound = page.locator('.orangehrm-horizontal-padding .oxd-text--span').first();
  }

  /** The row that contains `text`. Our test data is unique, so this matches at most one row. */
  row(text: string): Locator {
    return this.rows.filter({ hasText: text });
  }

  async clickDelete(text: string): Promise<void> {
    await this.row(text).getByRole('button').filter({ has: this.page.locator('.bi-trash') }).click();
  }
}
```

### 9.20 `src/pages/login.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes, urlPatterns } from '../config/routes';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorAlert: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorAlert = page.locator('.oxd-alert-content-text');
  }

  async open(): Promise<void> {
    await this.page.goto(routes.login);
    await this.usernameInput.waitFor();
  }

  /** Submits the form. Empty strings leave a field blank (for validation scenarios). */
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /** Logs in and waits until the dashboard has loaded. */
  async loginSuccessfully(username: string, password: string): Promise<void> {
    await this.open();
    await this.login(username, password);
    await this.page.waitForURL(urlPatterns.dashboard);
  }
}
```

### 9.21 `src/pages/dashboard.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import { BasePage } from './base.page';

export class DashboardPage extends BasePage {
  readonly widgetTitles: Locator;

  constructor(page: Page) {
    super(page);
    this.widgetTitles = page.locator('.orangehrm-dashboard-widget-name');
  }

  /** Goes straight to the dashboard URL (used to check that a logged-out user is sent back to login). */
  async open(): Promise<void> {
    await this.page.goto(routes.dashboard);
  }

  widget(title: string): Locator {
    return this.widgetTitles.filter({ hasText: title });
  }
}
```

### 9.22 `src/pages/employee-list.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import { BasePage } from './base.page';
import { ConfirmDialog } from './components/confirm-dialog.component';
import { ResultsTable } from './components/results-table.component';

/** PIM > Employee List */
export class EmployeeListPage extends BasePage {
  readonly results: ResultsTable;
  private readonly searchButton: Locator;
  private readonly confirmDialog: ConfirmDialog;

  constructor(page: Page) {
    super(page);
    this.results = new ResultsTable(page);
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.confirmDialog = new ConfirmDialog(page);
  }

  async open(): Promise<void> {
    await this.page.goto(routes.employeeList);
    // Wait for the initial list to finish loading, otherwise it can overwrite our search results.
    await this.results.recordsFound.waitFor();
  }

  async searchByName(name: string): Promise<void> {
    await this.textInput('Employee Name').fill(name);
    await this.searchButton.click();
  }

  async deleteEmployee(name: string): Promise<void> {
    await this.results.clickDelete(name);
    await this.confirmDialog.confirmDelete();
  }
}
```

### 9.23 `src/pages/add-employee.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes, urlPatterns } from '../config/routes';
import type { EmployeeData } from '../utils/unique-data';
import { BasePage } from './base.page';

export type NamePart = 'First Name' | 'Middle Name' | 'Last Name';

/** PIM > Add Employee */
export class AddEmployeePage extends BasePage {
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.saveButton = page.getByRole('button', { name: 'Save' });
  }

  async open(): Promise<void> {
    await this.page.goto(routes.addEmployee);
    await this.nameInput('First Name').waitFor();
  }

  /** The three name inputs share one label ("Employee Full Name"), so they are found by placeholder. */
  nameInput(part: NamePart): Locator {
    return this.page.getByPlaceholder(part, { exact: true });
  }

  nameError(part: NamePart): Locator {
    return this.page
      .locator('.oxd-input-field-bottom-space')
      .filter({ has: this.nameInput(part) })
      .locator('.oxd-input-field-error-message');
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }

  /** Fills and saves the form, waits for the employee profile page and returns the new empNumber. */
  async addEmployee(employee: EmployeeData): Promise<number> {
    await this.nameInput('First Name').fill(employee.firstName);
    await this.nameInput('Middle Name').fill(employee.middleName);
    await this.nameInput('Last Name').fill(employee.lastName);
    await this.textInput('Employee Id').fill(employee.employeeId);
    await this.save();
    await this.page.waitForURL(urlPatterns.personalDetails);
    const match = this.page.url().match(urlPatterns.personalDetails);
    if (!match) {
      throw new Error(`Unexpected URL after saving an employee: ${this.page.url()}`);
    }
    return Number(match[1]);
  }
}
```

### 9.24 `src/pages/personal-details.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import { expect } from '../support/assertions';
import { BasePage } from './base.page';

export type Gender = 'Male' | 'Female';

/** Employee profile > Personal Details. Used by PIM (as admin) and My Info (as the employee). */
export class PersonalDetailsPage extends BasePage {
  readonly employeeNameHeading: Locator;
  readonly firstNameInput: Locator;
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.employeeNameHeading = page.locator('.orangehrm-edit-employee-name');
    this.firstNameInput = page.getByPlaceholder('First Name', { exact: true });
    // The Personal Details form is the first form; the Attachments section below has its own buttons.
    this.saveButton = page.locator('form').first().getByRole('button', { name: 'Save' });
  }

  async open(empNumber: number): Promise<void> {
    await this.page.goto(routes.personalDetails(empNumber));
    await this.waitUntilLoaded();
  }

  /**
   * The form renders empty first and is filled by an API call a moment later.
   * Typing before that would be overwritten, so wait until First Name has a value.
   */
  async waitUntilLoaded(): Promise<void> {
    await expect(this.firstNameInput).not.toHaveValue('');
  }

  /** A profile tab such as "Personal Details" or "Contact Details". */
  tab(name: string): Locator {
    return this.page.locator('.orangehrm-tabs-wrapper').getByRole('link', { name, exact: true });
  }

  /** The input for a text field of the form: "First Name", "Middle Name", "Last Name", "Other Id", ... */
  fieldInput(field: string): Locator {
    // The three name inputs share one label ("Employee Full Name"), so they are found by placeholder.
    if (field === 'First Name' || field === 'Middle Name' || field === 'Last Name') {
      return this.page.getByPlaceholder(field, { exact: true });
    }
    return this.textInput(field);
  }

  genderOption(gender: Gender): Locator {
    return this.page.getByLabel(gender, { exact: true });
  }

  /** Sets one field. "Gender" takes "Male" or "Female"; every other field is a text input. */
  async setField(field: string, value: string): Promise<void> {
    if (field === 'Gender') {
      // The radio input is visually hidden; clicking its label text is what a user does.
      await this.page.getByText(value, { exact: true }).click();
    } else {
      await this.fieldInput(field).fill(value);
    }
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitUntilLoaded();
  }
}
```

### 9.25 `src/pages/system-users.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes, urlPatterns } from '../config/routes';
import type { UserRole } from '../utils/unique-data';
import { BasePage } from './base.page';
import { ConfirmDialog } from './components/confirm-dialog.component';
import { ResultsTable } from './components/results-table.component';

/** Admin > User Management > Users */
export class SystemUsersPage extends BasePage {
  readonly results: ResultsTable;
  private readonly searchButton: Locator;
  private readonly addButton: Locator;
  private readonly confirmDialog: ConfirmDialog;

  constructor(page: Page) {
    super(page);
    this.results = new ResultsTable(page);
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.addButton = page.getByRole('button', { name: 'Add' });
    this.confirmDialog = new ConfirmDialog(page);
  }

  async open(): Promise<void> {
    await this.page.goto(routes.systemUsers);
    // Wait for the initial list to finish loading, otherwise it can overwrite our search results.
    await this.results.recordsFound.waitFor();
  }

  async search(username: string, role?: UserRole): Promise<void> {
    await this.textInput('Username').fill(username);
    if (role) {
      await this.selectOption('User Role', role);
    }
    await this.searchButton.click();
  }

  async startAddingUser(): Promise<void> {
    await this.addButton.click();
    await this.page.waitForURL(urlPatterns.addSystemUser);
  }

  async deleteUser(username: string): Promise<void> {
    await this.results.clickDelete(username);
    await this.confirmDialog.confirmDelete();
  }
}
```

### 9.26 `src/pages/add-system-user.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { urlPatterns } from '../config/routes';
import type { EmployeeData, SystemUserData } from '../utils/unique-data';
import { BasePage } from './base.page';

/** Admin > User Management > Add User */
export class AddSystemUserPage extends BasePage {
  private readonly saveButton: Locator;

  constructor(page: Page) {
    super(page);
    this.saveButton = page.getByRole('button', { name: 'Save' });
  }

  async createUser(user: SystemUserData, employee: EmployeeData): Promise<void> {
    await this.selectOption('User Role', user.role);
    await this.chooseSuggestion('Employee Name', employee.firstName, employee.firstName);
    await this.selectOption('Status', user.status);
    await this.textInput('Username').fill(user.username);
    await this.textInput('Password').fill(user.password);
    await this.textInput('Confirm Password').fill(user.password);
    await this.saveButton.click();
    await this.page.waitForURL(urlPatterns.systemUsers);
  }
}
```

### 9.27 `src/pages/directory.page.ts`

```ts
import type { Locator, Page } from 'playwright';
import { routes } from '../config/routes';
import type { EmployeeData } from '../utils/unique-data';
import { BasePage } from './base.page';
import { ResultsTable } from './components/results-table.component';

export class DirectoryPage extends BasePage {
  private readonly results: ResultsTable;
  private readonly cards: Locator;
  private readonly searchButton: Locator;

  constructor(page: Page) {
    super(page);
    this.results = new ResultsTable(page);
    this.cards = page.locator('.orangehrm-directory-card');
    this.searchButton = page.getByRole('button', { name: 'Search' });
  }

  async open(): Promise<void> {
    await this.page.goto(routes.directory);
    // Wait for the initial list to finish loading, otherwise it can overwrite our search results.
    await this.results.recordsFound.waitFor();
  }

  card(text: string): Locator {
    return this.cards.filter({ hasText: text });
  }

  /** The Directory only accepts a name picked from the suggestions. */
  async searchFor(employee: EmployeeData): Promise<void> {
    await this.chooseSuggestion('Employee Name', employee.firstName, employee.firstName);
    await this.searchButton.click();
  }

  /** Types a name without picking a suggestion, then searches. */
  async searchByTypedName(name: string): Promise<void> {
    await this.textInput('Employee Name').fill(name);
    await this.searchButton.click();
  }
}
```

### 9.28 `src/pages/index.ts`

```ts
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
```

### 9.29 `src/support/world.ts`

```ts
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
```

### 9.30 `src/support/hooks.ts`

```ts
import { After, AfterAll, Before, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, firefox, webkit, type Browser } from 'playwright';
import { config } from '../config/env';
import { createPageObjects } from '../pages';
import { toFileName } from '../utils/file-name';
import type { CustomWorld } from './world';

const TRACES_DIR = 'reports/traces';
const VIDEOS_DIR = 'reports/videos';
const browserTypes = { chromium, firefox, webkit };

setDefaultTimeout(config.timeouts.step);

// One browser per worker process: started once, shared by all scenarios of that worker.
let browser: Browser;

BeforeAll(async function () {
  browser = await browserTypes[config.browser].launch({ headless: config.headless, slowMo: config.slowMo });
});

// A fresh context (own cookies and storage) for every scenario keeps scenarios independent.
Before(async function (this: CustomWorld) {
  this.context = await browser.newContext({
    baseURL: config.baseUrl,
    viewport: { width: 1366, height: 768 },
    recordVideo: config.recordVideo ? { dir: `${VIDEOS_DIR}/tmp` } : undefined,
  });
  this.context.setDefaultTimeout(config.timeouts.action);
  this.context.setDefaultNavigationTimeout(config.timeouts.navigation);
  await this.context.tracing.start({ screenshots: true, snapshots: true });

  this.page = await this.context.newPage();
  this.pages = createPageObjects(this.page);
});

After(async function (this: CustomWorld, { pickle, result }) {
  const fileName = `${toFileName(pickle.name)}-${Date.now()}`;
  try {
    if (result?.status === Status.FAILED) {
      const screenshot = await this.page.screenshot({ fullPage: true });
      this.attach(screenshot, 'image/png');
      const tracePath = `${TRACES_DIR}/${fileName}.zip`;
      await this.context.tracing.stop({ path: tracePath });
      this.log(`Trace saved to ${tracePath}. Open it with: npx playwright show-trace ${tracePath}`);
    } else {
      await this.context.tracing.stop();
    }

    // A video is only complete after its context closes, so save it after close().
    const video = this.page.video();
    await this.context.close();
    if (video) {
      await video.saveAs(`${VIDEOS_DIR}/${fileName}.webm`);
      await video.delete();
    }
  } finally {
    await this.cleanUp();
  }
});

AfterAll(async function () {
  await browser?.close();
});
```

### 9.31 `features/login.feature`

```gherkin
@login
Feature: Login
  As an OrangeHRM user
  I want to log in with my credentials
  So that only authorised people can use the system

  Background:
    Given I open the login page

  @smoke @regression
  Scenario: Admin logs in with valid credentials
    When I log in with the admin credentials
    Then I am taken to the dashboard
    And the page title is "Dashboard"

  @regression
  Scenario Outline: Login is rejected for invalid credentials (<case>)
    When I log in with username "<username>" and password "<password>"
    Then I see the login error "Invalid credentials"
    And I see the login page

    Examples:
      | case             | username     | password       |
      | wrong password   | Admin        | wrong-password |
      | unknown username | unknown-user | admin123       |
      | both wrong       | unknown-user | wrong-password |

  @regression
  Scenario: Username and password are required
    When I log in with username "" and password ""
    Then I see these login validation messages:
      | field    | message  |
      | Username | Required |
      | Password | Required |

  @regression
  Scenario Outline: A single missing field is reported (<field>)
    When I log in with username "<username>" and password "<password>"
    Then the login field "<field>" shows "Required"

    Examples:
      | field    | username | password |
      | Username |          | admin123 |
      | Password | Admin    |          |
```

### 9.32 `features/dashboard.feature`

```gherkin
@dashboard
Feature: Dashboard
  As an admin
  I want an overview page after logging in
  So that I can reach the main information quickly

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Dashboard widgets are visible
    Then the page title is "Dashboard"
    And I see these dashboard widgets:
      | widget                   |
      | Time at Work             |
      | My Actions               |
      | Quick Launch             |
      | Buzz Latest Posts        |
      | Employees on Leave Today |

  @regression
  Scenario: Main menu shows the admin modules
    Then the main menu contains:
      | item      |
      | Admin     |
      | PIM       |
      | Leave     |
      | My Info   |
      | Directory |
      | Dashboard |
```

### 9.33 `features/pim.feature`

```gherkin
@pim
Feature: PIM - employee management
  As an HR admin
  I want to add, find, edit and delete employees
  So that employee records stay up to date

  Every scenario works only on employees it creates itself (unique names),
  because the demo site is shared with other people.

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Add a new employee and find it by name
    When I add a new employee with a unique name
    Then the profile shows the new employee's name
    When I search the employee list for that employee
    Then the employee appears in the results
    And the results show "(1) Record Found"

  @regression
  Scenario: Edit an employee's personal details
    Given an employee exists
    When I open that employee's personal details
    And I update the personal details:
      | field       | value      |
      | Middle Name | Edited     |
      | Other Id    | QA-OTHER-1 |
    Then I see the success message "Successfully Updated"
    And after reloading, the personal details show:
      | field       | value      |
      | Middle Name | Edited     |
      | Other Id    | QA-OTHER-1 |

  @regression
  Scenario: Delete an employee
    Given an employee exists
    When I delete that employee from the employee list
    Then I see the success message "Successfully Deleted"
    When I search the employee list for that employee
    Then the results show "No Records Found"

  @regression
  Scenario: First and last name are required
    When I try to save a new employee without a name
    Then the employee name fields show these messages:
      | field      | message  |
      | First Name | Required |
      | Last Name  | Required |
```

### 9.34 `features/admin.feature`

```gherkin
@admin
Feature: Admin - system users
  As an admin
  I want to manage who can log in
  So that every employee has the right access

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Search system users by username and role
    Given an employee with an ESS login exists
    When I search system users for that username and the role "ESS"
    Then the results show that user with the role "ESS"
    And the results show "(1) Record Found"

  @regression
  Scenario: Search for a username that does not exist
    When I search system users for a username that does not exist
    Then the results show "No Records Found"

  @regression
  Scenario: Add a system user for a new employee, then delete it
    Given an employee exists
    When I add a system user for that employee with the role "ESS"
    And I search system users for that username and the role "ESS"
    Then the results show that user with the role "ESS"
    When I delete that system user
    Then I see the success message "Successfully Deleted"
    When I search system users for that username
    Then the results show "No Records Found"
```

### 9.35 `features/directory.feature`

```gherkin
@directory
Feature: Directory
  As an employee
  I want to look people up in the company directory
  So that I can find a colleague quickly

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: Find an employee in the directory
    Given an employee exists
    When I search the directory for that employee
    Then the directory shows a card for that employee
    And the results show "(1) Record Found"

  @regression
  Scenario: A typed name must be picked from the suggestions
    When I search the directory by typing a name without choosing a suggestion
    Then the directory name field shows "Invalid"
```

### 9.36 `features/my-info.feature`

```gherkin
@myinfo
Feature: My Info
  As an employee
  I want to see and update my own personal details
  So that HR has correct information about me

  Each scenario logs in as a brand-new employee created for it,
  so the shared admin account's data is never changed.

  Background:
    Given an employee with an ESS login exists
    And I log in as that employee

  @smoke @regression
  Scenario: Employee views their own profile
    Then the top bar shows that employee's name
    When I open the "My Info" menu
    Then my personal details show my name
    And I see these profile tabs:
      | tab                |
      | Personal Details   |
      | Contact Details    |
      | Emergency Contacts |
      | Job                |
      | Qualifications     |

  @regression
  Scenario: Employee updates their own personal details
    When I open the "My Info" menu
    And I update the personal details:
      | field       | value  |
      | Middle Name | Edited |
      | Gender      | Female |
    Then I see the success message "Successfully Updated"
    And after reloading, the personal details show:
      | field       | value  |
      | Middle Name | Edited |
      | Gender      | Female |
```

### 9.37 `features/logout.feature`

```gherkin
@logout
Feature: Logout
  As a logged-in user
  I want to log out
  So that nobody else can use my session

  Background:
    Given I am logged in as the admin user

  @smoke @regression
  Scenario: User logs out from the user menu
    When I log out
    Then I see the login page

  @regression
  Scenario: A logged-out user cannot open the dashboard
    When I log out
    And I try to open the dashboard directly
    Then I see the login page
```

### 9.38 `src/step-definitions/common.steps.ts`

```ts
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
```

### 9.39 `src/step-definitions/login.steps.ts`

```ts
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
```

### 9.40 `src/step-definitions/dashboard.steps.ts`

```ts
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
```

### 9.41 `src/step-definitions/pim.steps.ts`

```ts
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
```

### 9.42 `src/step-definitions/personal-details.steps.ts`

```ts
// Personal Details steps, shared by PIM (admin edits an employee) and My Info (employee edits themself).
import { type DataTable, Then, When } from '@cucumber/cucumber';
import type { Gender } from '../pages/personal-details.page';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';

When("I open that employee's personal details", async function (this: CustomWorld) {
  await this.pages.personalDetails.open(this.empNumber());
});

When('I update the personal details:', async function (this: CustomWorld, table: DataTable) {
  await this.pages.personalDetails.waitUntilLoaded();
  for (const row of table.hashes()) {
    await this.pages.personalDetails.setField(row.field, row.value);
  }
  await this.pages.personalDetails.save();
});

Then('after reloading, the personal details show:', async function (this: CustomWorld, table: DataTable) {
  const details = this.pages.personalDetails;
  await details.reload();
  for (const row of table.hashes()) {
    if (row.field === 'Gender') {
      await expect(details.genderOption(row.value as Gender)).toBeChecked();
    } else {
      await expect(details.fieldInput(row.field)).toHaveValue(row.value);
    }
  }
});
```

### 9.43 `src/step-definitions/admin.steps.ts`

```ts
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
```

### 9.44 `src/step-definitions/directory.steps.ts`

```ts
import { Then, When } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { uniqueSuffix } from '../utils/unique-data';

When('I search the directory for that employee', async function (this: CustomWorld) {
  await this.pages.directory.open();
  await this.pages.directory.searchFor(this.employee());
});

When('I search the directory by typing a name without choosing a suggestion', async function (this: CustomWorld) {
  await this.pages.directory.open();
  await this.pages.directory.searchByTypedName(`Nobody ${uniqueSuffix()}`);
});

Then('the directory shows a card for that employee', async function (this: CustomWorld) {
  const employee = this.employee();
  const card = this.pages.directory.card(employee.firstName);
  await expect(card).toBeVisible();
  await expect(card).toContainText(employee.lastName);
});

Then('the directory name field shows {string}', async function (this: CustomWorld, message: string) {
  await expect(this.pages.directory.fieldError('Employee Name')).toHaveText(message);
});
```

### 9.45 `src/step-definitions/my-info.steps.ts`

```ts
import { type DataTable, Then } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';
import { fullName } from '../utils/unique-data';

Then("the top bar shows that employee's name", async function (this: CustomWorld) {
  await expect(this.pages.topBar.userName).toHaveText(fullName(this.employee()));
});

Then('my personal details show my name', async function (this: CustomWorld) {
  const employee = this.employee();
  await expect(this.pages.personalDetails.employeeNameHeading).toHaveText(fullName(employee));
  await expect(this.pages.personalDetails.fieldInput('First Name')).toHaveValue(employee.firstName);
  await expect(this.pages.personalDetails.fieldInput('Last Name')).toHaveValue(employee.lastName);
});

Then('I see these profile tabs:', async function (this: CustomWorld, table: DataTable) {
  for (const row of table.hashes()) {
    await expect(this.pages.personalDetails.tab(row.tab)).toBeVisible();
  }
});
```

### 9.46 `src/step-definitions/logout.steps.ts`

```ts
import { When } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world';

When('I log out', async function (this: CustomWorld) {
  await this.pages.topBar.logout();
});

When('I try to open the dashboard directly', async function (this: CustomWorld) {
  await this.pages.dashboard.open();
});
```

### 9.47 `scripts/generate-report.mts`

```ts
// Builds one HTML report from every Cucumber JSON file in reports/json.
// Run after the tests: npm run report  ->  open reports/html/index.html
import { existsSync, readdirSync } from 'node:fs';
import { generate } from 'multiple-cucumber-html-reporter';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const JSON_DIR = 'reports/json';

if (!existsSync(JSON_DIR) || readdirSync(JSON_DIR).length === 0) {
  console.error(`No Cucumber JSON found in ${JSON_DIR}. Run the tests first.`);
  process.exit(1);
}

// Set explicitly so the report never contains the machine's user or host name.
const runner = process.env.CI ? 'github-actions' : 'local-run';

await generate({
  jsonDir: JSON_DIR,
  reportPath: 'reports/html',
  pageTitle: 'OrangeHRM BDD Report',
  reportName: 'OrangeHRM - Playwright + Cucumber + TypeScript',
  displayDuration: true,
  metadata: {
    browser: { name: process.env.BROWSER ?? 'chromium', version: 'latest' },
    device: runner,
    platform: { name: process.platform, version: process.version },
    username: runner,
    hostname: runner,
  },
  // v4 format: a flat key/value object.
  customData: {
    username: runner,
    hostname: runner,
    projectName: 'OrangeHRM Playwright BDD',
    environment: process.env.BASE_URL ?? 'https://opensource-demo.orangehrmlive.com',
    ciPipeline: process.env.CI ? 'GitHub Actions' : 'Local',
    buildNumber: process.env.GITHUB_RUN_NUMBER ?? 'local',
  },
});
```

### 9.48 `scripts/clean-reports.mts`

```ts
// Deletes generated report output but keeps reports/.gitkeep.
import { rmSync } from 'node:fs';

for (const folder of ['json', 'html', 'traces', 'videos']) {
  rmSync(`reports/${folder}`, { recursive: true, force: true });
}
console.log('Report folders cleaned.');
```

### 9.49 `.github/workflows/bdd.yml`

```yaml
name: BDD UI tests

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

# One run per branch at a time: the demo site is shared, so do not hammer it.
concurrency:
  group: bdd-${{ github.ref }}
  cancel-in-progress: true

jobs:
  smoke:
    name: Typecheck + smoke (chromium)
    runs-on: ubuntu-latest
    timeout-minutes: 20
    env:
      BROWSER: chromium
      HEADLESS: 'true'
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Chromium
        run: npx playwright install --with-deps chromium

      - name: Typecheck
        run: npm run typecheck

      - name: Smoke tests
        run: npm run test:smoke

      - name: Build HTML report
        if: always()
        run: npm run report

      - name: Upload smoke report
        if: always()
        uses: actions/upload-artifact@v7
        with:
          name: smoke-report
          path: reports/
          retention-days: 14

  regression:
    name: Regression (chromium)
    needs: smoke
    runs-on: ubuntu-latest
    timeout-minutes: 40
    env:
      BROWSER: chromium
      HEADLESS: 'true'
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Chromium
        run: npx playwright install --with-deps chromium

      - name: Regression tests
        run: npm run test:regression

      - name: Build HTML report
        if: always()
        run: npm run report

      - name: Upload regression report
        if: always()
        uses: actions/upload-artifact@v7
        with:
          name: regression-report
          path: reports/
          retention-days: 14
```

### 9.50 `README.md`

````markdown
# OrangeHRM BDD UI Tests - Playwright + Cucumber + TypeScript

Behaviour-driven UI tests for the [OrangeHRM open-source demo](https://opensource-demo.orangehrmlive.com).
Scenarios are written in Gherkin, steps in TypeScript, and the browser is driven by Playwright.

## What it covers

| Feature   | Scenarios                                                                       |
|-----------|---------------------------------------------------------------------------------|
| Login     | valid login, invalid credentials (Scenario Outline), required-field validation  |
| Dashboard | widgets visible, main menu items                                                |
| PIM       | add + search an employee, edit personal details, delete, required fields        |
| Admin     | search users by username and role, add a user then delete it, no-match search   |
| Directory | find an employee, a typed name must be picked from the suggestions              |
| My Info   | a new employee logs in, views and updates their own personal details            |
| Logout    | logout, protected page redirects to login after logout                          |

Tags: `@smoke` (fast, critical path), `@regression` (everything), plus one tag per feature
(`@login`, `@dashboard`, `@pim`, `@admin`, `@directory`, `@myinfo`, `@logout`). `@wip` is always skipped.

## Tech stack

- [@cucumber/cucumber](https://github.com/cucumber/cucumber-js) 13 - Gherkin runner
- [Playwright](https://playwright.dev) 1.65 - browser automation (library mode) and its web-first `expect`
- TypeScript 7 (strict) - `npm run typecheck`; [tsx](https://tsx.is) loads the `.ts` files at run time
- [multiple-cucumber-html-reporter](https://github.com/WasiqB/multiple-cucumber-html-reporter) 4 - HTML report
- dotenv - local settings in `.env`
- GitHub Actions - typecheck, smoke and regression on Chromium

## Getting started

Requirements: Node.js 22 or 24.

```bash
npm install
npx playwright install chromium        # add firefox / webkit if you want to run them
cp .env.example .env                   # Windows PowerShell: Copy-Item .env.example .env
npm run test:smoke
npm run report                         # then open reports/html/index.html
```

## Commands

| Command                   | What it does                                          |
|---------------------------|-------------------------------------------------------|
| `npm test`                | all scenarios except `@wip`                           |
| `npm run test:smoke`      | `@smoke` scenarios                                    |
| `npm run test:regression` | `@regression` scenarios                               |
| `npm run test:parallel`   | `@regression` scenarios in 2 parallel workers         |
| `npm run report`          | builds `reports/html/index.html` from `reports/json/` |
| `npm run typecheck`       | `tsc --noEmit` on all TypeScript                      |
| `npm run clean`           | deletes generated report folders                      |

Run one feature or scenario:

```bash
npx cucumber-js --tags @pim
npx cucumber-js --name "Delete an employee"
```

## Settings (`.env`)

| Variable          | Default                                     | Meaning                               |
|-------------------|---------------------------------------------|---------------------------------------|
| `BASE_URL`        | `https://opensource-demo.orangehrmlive.com` | application under test                |
| `ADMIN_USERNAME`  | `Admin`                                     | public demo admin user                |
| `ADMIN_PASSWORD`  | `admin123`                                  | public demo admin password            |
| `BROWSER`         | `chromium`                                  | `chromium`, `firefox` or `webkit`     |
| `HEADLESS`        | `true`                                      | `false` shows the browser             |
| `SLOW_MO`         | `0`                                         | ms pause between actions (debugging)  |
| `RECORD_VIDEO`    | `false`                                     | `true` saves `reports/videos/*.webm`  |

## Reports and debugging

- `reports/json/<profile>.json` - raw Cucumber results, one file per profile.
- `reports/html/index.html` - the HTML report (`npm run report`). Failed steps have a screenshot attached.
- `reports/traces/<scenario>.zip` - Playwright trace of every failed scenario.
  Open it with `npx playwright show-trace reports/traces/<file>.zip` to step through actions, DOM and network.
- `reports/videos/<scenario>.webm` - one video per scenario when `RECORD_VIDEO=true`.

## How it is built

```
features/ (Gherkin)  ->  src/step-definitions/ (thin glue)  ->  src/pages/ (page objects: locators + actions)
                                    |
                                    +--> this.data (scenario data)   src/api/ (test-data set-up and clean-up)
```

- **World** (`src/support/world.ts`): a new `CustomWorld` per scenario holds the Playwright `page`,
  all page objects (`this.pages`) and the data the scenario created (`this.data`).
- **Hooks** (`src/support/hooks.ts`): one browser per worker, a new browser context per scenario,
  screenshot + trace on failure, optional video, and clean-up of created test data.
- **Page objects** (`src/pages/`): every locator lives here. `BasePage` has helpers for OrangeHRM's
  `.oxd-*` form widgets; components cover the sidebar menu, top bar, toast, results table and confirm dialog.
- **Steps** contain no selectors. They call page objects and assert with Playwright's `expect`
  (configured with a 30 s timeout in `src/support/assertions.ts`).

## Working with a shared demo site

The demo is public: other people change data at the same time and it is reset regularly. So:

- every scenario creates its own data with a unique suffix (`src/utils/unique-data.ts`);
- assertions only look at data the scenario created;
- set-up data (an employee, a login) is created through the OrangeHRM REST API, which is faster and more
  reliable than the UI; the behaviour under test always goes through the UI;
- every employee a scenario creates is deleted in the `After` hook (this also removes its login);
- timeouts are generous and there are no fixed sleeps: Playwright waits automatically.

## Continuous integration

`.github/workflows/bdd.yml` runs on push to `main`, on pull requests and on demand:

1. **smoke** job: `npm ci`, install Chromium, `npm run typecheck`, `npm run test:smoke`, build and upload the report.
2. **regression** job (runs after smoke passes): `npm run test:regression`, build and upload the report.

Reports are uploaded as artifacts (`smoke-report`, `regression-report`) even when tests fail.
On CI a failed scenario is retried once, because the shared demo can be slow.
````

---

## 10. Build order and acceptance checks

Build in this order, so every step can be checked:

1. `package.json`, `tsconfig.json`, `cucumber.js`, `.gitignore`, `.env.example`, `reports/.gitkeep`, `test-data/*`.
   Run `npm install` and `npx playwright install chromium`. Copy `.env.example` to `.env`.
2. `src/config`, `src/utils`, `src/api`, `src/support/assertions.ts`.
3. `src/pages` (base page, components, page objects, `index.ts`).
4. `src/support/world.ts`, `src/support/hooks.ts`.
5. `features/*.feature`, then `src/step-definitions/*.ts`.
6. `scripts/*.mts`, `.github/workflows/bdd.yml`, `README.md`.

Acceptance checks (all must pass; these results were observed when the spec was written):

| Command                                  | Expected                                                         |
|------------------------------------------|------------------------------------------------------------------|
| `npm run typecheck`                      | exit code 0, no output from tsc                                  |
| `npx cucumber-js --dry-run`              | 22 scenarios, 0 undefined, 0 ambiguous steps                     |
| `npm run test:smoke`                     | 7 scenarios passed (about 2-3 minutes)                           |
| `npm run test:regression`                | 22 scenarios passed (about 4 minutes)                            |
| `npm run test:parallel`                  | 22 scenarios passed (about 2-3 minutes)                          |
| `RECORD_VIDEO=true npx cucumber-js --tags @logout` (Git Bash; PowerShell: `$env:RECORD_VIDEO='true'; npx cucumber-js --tags @logout`) | `reports/videos/` has readable names like `user-logs-out-from-the-user-menu-<timestamp>.webm` |
| `npm run report`                         | `reports/html/index.html` exists; searching the `reports/` folder for the OS user name or host name finds nothing |
| After any run                            | no employees named `Qa<suffix>` are left on the demo (clean-up works) |

To check failure evidence once, temporarily change an expected text in a feature (for example
`"Dashboard"` -> `"Dashboard X"`), run that scenario, confirm the screenshot is in the HTML report and the trace
zip is in `reports/traces/`, then revert the change.

## 11. Troubleshooting

| Symptom                                                    | Cause / fix                                                                     |
|------------------------------------------------------------|---------------------------------------------------------------------------------|
| `Cannot use 'progress-bar' formatter ... not a TTY`        | do not use `progress-bar`; the profiles use `progress`                          |
| `TS5108: Option 'moduleResolution=node10' has been removed`| TypeScript 7: use `nodenext` as in the given tsconfig                           |
| `ERR_PACKAGE_PATH_NOT_EXPORTED` for the reporter           | the reporter is ESM-only: keep the report script as `.mts` and run it with tsx  |
| Expected value set but field is empty after Save           | the form was not loaded yet; call `waitUntilLoaded()` before typing             |
| Search result missing although the record exists           | searched before the list's first load finished; `open()` must wait for "Records Found" |
| "Successfully Saved" toast not found                       | it disappeared during the navigation that follows Save; assert the outcome instead |
| Occasional timeouts                                        | the demo is slow or being reset; re-run. CI already retries once                |
