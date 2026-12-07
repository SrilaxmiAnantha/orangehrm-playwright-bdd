# OrangeHRM BDD UI Tests - Cucumber + Playwright + TypeScript

![BDD Tests](https://github.com/SrilaxmiAnantha/orangehrm-playwright-bdd/actions/workflows/bdd.yml/badge.svg)

A behaviour-driven UI test framework for the public [OrangeHRM demo](https://opensource-demo.orangehrmlive.com).
Scenarios are written in plain-English Gherkin, the steps are TypeScript, and Playwright drives the browser.
It has 22 scenarios across 7 features (login, dashboard, PIM, admin, directory, my info, logout), HTML reports,
failure traces and a GitHub Actions pipeline.

## Demo

![Demo: scenarios running in Chromium](docs/demo.gif)

Recorded from a real run (`RECORD_VIDEO=true npm test`): adding an employee in PIM and finding it by name, an admin login, and a system user search.
Full-quality video of one scenario: [docs/demo.webm](docs/demo.webm).

| Screenshot | What it shows |
|------------|---------------|
| ![Report overview](docs/screenshots/01-report-overview.png) | HTML report overview: 7 features, 22 scenarios and 139 steps, all passed |
| ![Report feature page](docs/screenshots/02-report-feature.png) | Feature detail page with every scenario and its steps |
| ![Console summary](docs/screenshots/05-console-summary.png) | Console summary of `npm test` followed by `npm run report` |
| ![PIM employee search](docs/screenshots/03-app-pim-employee-search.png) | The app during the "Add a new employee and find it by name" scenario |
| ![Dashboard](docs/screenshots/04-app-dashboard.png) | The dashboard after logging in as the admin user |

## Why BDD?

- **Readable by everyone.** A feature file reads like a requirement, so testers, developers and product people can review it.
- **One sentence, one step.** Steps are written once and reused across scenarios, so new tests are mostly new Gherkin.
- **Clear separation of concerns.** Gherkin says *what* happens, step definitions are thin glue, and page objects know *how* the UI works.
  When the UI changes, only a page object changes.
- **Data tables and Scenario Outlines** cover many inputs without copy-pasted tests.

## Tech stack

| Tool | Version | Used for |
|------|---------|----------|
| [@cucumber/cucumber](https://github.com/cucumber/cucumber-js) | 13 | Gherkin runner, hooks, tags, parallel workers |
| [Playwright](https://playwright.dev) | 1.65 | Browser automation (library mode), web-first `expect`, traces, video |
| TypeScript | 7 (strict) | Typed steps and page objects; `tsx` runs the `.ts` files directly |
| [multiple-cucumber-html-reporter](https://github.com/WasiqB/multiple-cucumber-html-reporter) | 4 | HTML report from Cucumber JSON |
| dotenv | 18 | Local settings from `.env` |
| GitHub Actions | - | Typecheck, smoke and regression on every push |

## Architecture

```mermaid
flowchart LR
    F["features/*.feature<br/>Gherkin scenarios"] --> S["src/step-definitions<br/>thin glue, no selectors"]
    S --> P["src/pages<br/>page objects + components<br/>(all locators live here)"]
    S --> W["World (this.data)<br/>per-scenario state"]
    S --> A["src/api<br/>REST set-up and clean-up"]
    P --> B["Playwright browser<br/>one context per scenario"]
    A --> D[("OrangeHRM demo")]
    B --> D
    H["Hooks<br/>browser, trace, video, clean-up"] -. wraps .-> S
    C["Cucumber JSON"] --> R["HTML report"]
    S -. results .-> C
```

Rules the code follows:

- Steps contain **no selectors**. They call page objects and assert with Playwright's `expect`.
- Every locator lives in `src/pages/`. `BasePage` wraps OrangeHRM's `.oxd-*` form widgets, and `components/` holds the
  parts shared by many pages (sidebar, top bar, toast, results table, confirm dialog).
- A new `CustomWorld` is created for every scenario and holds the `page`, the page objects (`this.pages`) and the data the
  scenario created (`this.data`).
- No fixed sleeps: Playwright waits automatically.

## Folder structure

```
orangehrm-playwright-bdd/
├── features/                  Gherkin files (login, dashboard, pim, admin, directory, my-info, logout)
├── src/
│   ├── step-definitions/      Step glue, one file per feature plus common.steps.ts
│   ├── pages/                 Page objects (locators + actions)
│   │   └── components/        Reusable UI parts: sidebar, top bar, toast, results table, confirm dialog
│   ├── api/                   OrangeHRM REST client used for test-data set-up and clean-up
│   ├── support/               World, hooks (browser lifecycle, trace, video) and expect config
│   ├── config/                env.ts (settings from .env) and routes.ts
│   └── utils/                 Unique test data generator, file-name helper
├── test-data/                 Static JSON test data
├── scripts/                   generate-report.mts, clean-reports.mts
├── reports/                   Generated: json, html, traces, videos (git-ignored)
├── .github/workflows/bdd.yml  CI pipeline
├── cucumber.js                Profiles: default, smoke, regression, parallel
├── .env.example               Settings template
└── SPEC.md                    Design specification
```

## Setup

Requirements: Node.js 22 or newer (developed on 24).

```bash
npm install
npx playwright install chromium     # add firefox and webkit if you want them
cp .env.example .env                # PowerShell: Copy-Item .env.example .env
npm run test:smoke
npm run report                      # then open reports/html/index.html
```

The only credentials are the public demo ones printed on the demo login page (`Admin` / `admin123`).

### Settings (`.env`)

| Variable | Default | Meaning |
|----------|---------|---------|
| `BASE_URL` | `https://opensource-demo.orangehrmlive.com` | Application under test |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `Admin` / `admin123` | Public demo admin login |
| `BROWSER` | `chromium` | `chromium`, `firefox` or `webkit` |
| `HEADLESS` | `true` | `false` shows the browser |
| `SLOW_MO` | `0` | Milliseconds between actions (debugging) |
| `RECORD_VIDEO` | `false` | `true` saves one `.webm` per scenario |

## Running the tests

| Command | What it does |
|---------|--------------|
| `npm test` | All scenarios except `@wip` |
| `npm run test:smoke` | `@smoke` scenarios (7) |
| `npm run test:regression` | `@regression` scenarios (all 22) |
| `npm run test:parallel` | Regression with 2 parallel workers |
| `npm run report` | Build `reports/html/index.html` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run clean` | Delete generated report folders |

**Tags.** `@smoke`, `@regression`, one tag per feature (`@login`, `@dashboard`, `@pim`, `@admin`, `@directory`,
`@myinfo`, `@logout`). `@wip` is always skipped.

```bash
npx cucumber-js --tags @pim                       # one feature
npx cucumber-js --tags "@smoke and @login"        # tag expression
npx cucumber-js --name "Delete an employee"       # one scenario by name
npx cucumber-js features/login.feature:12         # one scenario by line number
```

**Browsers, headed mode and video.** Settings are read from `.env`, but an environment variable overrides it
for a single run.

```bash
# bash / Git Bash
BROWSER=firefox npm run test:smoke
HEADLESS=false SLOW_MO=300 npm run test:smoke
RECORD_VIDEO=true npm run test:smoke              # videos in reports/videos

# PowerShell
$env:BROWSER = "webkit"; npm run test:smoke
$env:HEADLESS = "false"; $env:RECORD_VIDEO = "true"; npm run test:smoke
```

**Parallel.** `npm run test:parallel` uses Cucumber's `parallel: 2`. Each worker has its own browser, and every
scenario has its own browser context and its own uniquely named data, so scenarios do not interfere.
I kept it at 2 workers to be polite to the shared demo.

## Reports and CI

- `reports/json/<profile>.json` - raw Cucumber results, one file per profile.
- `reports/html/index.html` - HTML report from `npm run report`, with a screenshot on every failed step.
  Report metadata is set explicitly, so it never contains the machine's user or host name.
- `reports/traces/<scenario>.zip` - Playwright trace of each failed scenario:
  `npx playwright show-trace reports/traces/<file>.zip` shows actions, DOM snapshots and network.
- `reports/videos/<scenario>.webm` - when `RECORD_VIDEO=true`.

`.github/workflows/bdd.yml` runs on push to `main`, on pull requests and on demand:

1. **smoke** job: `npm ci`, install Chromium, `npm run typecheck`, `npm run test:smoke`, build the report.
2. **regression** job (only after smoke passes): `npm run test:regression`, build the report.

Both jobs upload their `reports/` folder as an artifact, even when tests fail. On CI a failed scenario is retried
once (`retry` in `cucumber.js`) because the shared demo can be slow. Only one run per branch is active at a time.

## Working with a shared demo environment

The demo site is public. Other people change data at the same time and it is reset periodically, so the framework is
defensive by design:

- **Unique data.** Every scenario builds its own employee or user with a unique suffix
  (`src/utils/unique-data.ts`: base-36 time plus a random part, safe across parallel workers). Names use
  obvious test prefixes such as `Qa` and `Bdd`; there is no real personal data.
- **Assert only on your own data.** Searches use the unique name, so rows created by other people never matter.
- **API for set-up, UI for behaviour.** Preconditions (an employee, an ESS login) are created through the OrangeHRM
  REST API, which is faster and less flaky. The behaviour being tested always goes through the UI.
- **Cleanup.** The `After` hook deletes every employee the scenario created (which also removes the linked login),
  even when the scenario fails.
- **Never touch shared accounts.** My Info scenarios create a fresh employee with a login instead of editing `Admin`.
- **Patient but not sleepy.** Generous timeouts and Playwright auto-waiting, with no `sleep` calls.

## How to add a new feature (worked example)

Example: a small feature, *the About dialog opens from the user menu*. The selectors below are
illustrative: check them against the live page (for example with `npx playwright codegen <BASE_URL>`).

**1. Write the scenario** in `features/about.feature`:

```gherkin
@about
Feature: About dialog
  As a logged-in user
  I want to open the About dialog
  So that I can see which product I am using

  Background:
    Given I am logged in as the admin user

  @regression
  Scenario: Open the About dialog from the user menu
    When I open the About dialog
    Then I see the About dialog titled "About"
```

**2. Put the locators and actions in the page object.** Add methods to `src/pages/components/top-bar.component.ts`,
or create `src/pages/about.page.ts` for a new page:

```ts
// in TopBar
readonly aboutDialog: Locator;
// in the constructor
this.aboutDialog = page.getByRole('dialog');

async openAbout(): Promise<void> {
  await this.userMenu.click();
  await this.page.getByRole('menuitem', { name: 'About' }).click();
}
```

If you created a new page class, register it in `createPageObjects` in `src/pages/index.ts`.

**3. Write the thin steps** in `src/step-definitions/about.steps.ts`. Check the existing steps first; `I am logged in as
the admin user` already exists and must not be repeated.

```ts
import { Then, When } from '@cucumber/cucumber';
import { expect } from '../support/assertions';
import type { CustomWorld } from '../support/world';

When('I open the About dialog', async function (this: CustomWorld) {
  await this.pages.topBar.openAbout();
});

Then('I see the About dialog titled {string}', async function (this: CustomWorld, title: string) {
  await expect(this.pages.topBar.aboutDialog).toContainText(title);
});
```

**4. Run it** and check types:

```bash
npx cucumber-js --tags @about
npm run typecheck
```

If the scenario creates data, register it in the World (`this.trackEmployee(empNumber)` in `world.ts`) so the
`After` hook removes it.

## Resume-ready bullet points

- Built a BDD UI automation framework with **Cucumber (Gherkin), Playwright and TypeScript**: 22 scenarios over 7 features
  of the OrangeHRM web app, organised with page objects and reusable components.
- Designed tests for a **shared, periodically reset demo environment**: unique generated data per scenario, assertions only
  on own data, API-based set-up and guaranteed clean-up in `After` hooks.
- Cut test set-up time and flakiness by creating preconditions through the **REST API** while verifying behaviour through the UI.
- Added **tag-based execution** (smoke / regression / per feature), 2-worker **parallel runs**, multi-browser support
  (Chromium, Firefox, WebKit) and configuration through environment variables.
- Produced **HTML reports** with failure screenshots, **Playwright traces** and optional video; metadata is set
  explicitly so reports contain no machine details.
- Set up a **GitHub Actions** pipeline: strict TypeScript typecheck, smoke gate, then regression, with report artifacts and a retry on CI.
- Kept the code interview-friendly: strict typing, no selectors in steps, no fixed sleeps and a small dependency list.
