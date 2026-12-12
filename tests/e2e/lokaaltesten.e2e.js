// Browsertest: op localhost kun je zonder inloggen testen; er wordt dan niets gesynchroniseerd.
import assert from 'node:assert/strict';
import { opzet } from './helpers.js';

const { page, url, fouten, verzoeken, sluit } = await opzet({ ingelogd: false });

try {
  await page.goto(url);
  await page.getByRole('button', { name: 'Lokaal testen zonder inloggen' }).click();
  await page.waitForSelector('text=Welkom', { timeout: 5000 }).catch(() => {});
  assert.equal(await page.locator('[data-actie=google]').count(), 0, 'inlogscherm is weg');
  assert.equal(verzoeken.filter((r) => r.url().includes('/rest/v1/')).length, 0, 'geen synchronisatie');
  assert.deepEqual(fouten, []);
  console.log('✓ lokaal testen: zonder inloggen verder op localhost, niets gesynchroniseerd');
} finally {
  await sluit();
}
