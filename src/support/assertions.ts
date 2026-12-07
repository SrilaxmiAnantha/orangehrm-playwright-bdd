import { expect as baseExpect } from '@playwright/test';
import { config } from '../config/env';

// Playwright's web-first assertions (they retry until the timeout), with a longer timeout for the slow demo.
// Import `expect` from this file, never directly from '@playwright/test'.
export const expect = baseExpect.configure({ timeout: config.timeouts.expect });
