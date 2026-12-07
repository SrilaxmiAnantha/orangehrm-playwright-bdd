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
