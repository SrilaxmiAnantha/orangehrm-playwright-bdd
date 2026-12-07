import { When } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world';

When('I log out', async function (this: CustomWorld) {
  await this.pages.topBar.logout();
});

When('I try to open the dashboard directly', async function (this: CustomWorld) {
  await this.pages.dashboard.open();
});
