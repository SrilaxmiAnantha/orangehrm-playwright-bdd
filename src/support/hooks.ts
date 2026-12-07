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
