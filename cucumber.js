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
