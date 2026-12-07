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
