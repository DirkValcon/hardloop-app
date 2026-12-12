// Browsertest: Apple Watch-gegevens ophalen en plakken op het afrondscherm.
import assert from 'node:assert/strict';
import { opzet, DIRK, houdStopIngedrukt } from './helpers.js';

const { page, url, fouten, shot, sluit } = await opzet({ vandaag: '2026-11-05', profiel: { ...DIRK, doelDatum: '2027-01-17' }, klokLoopt: true });

try {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(url);
  await page.getByRole('button', { name: 'Start training' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.clock.runFor(20 * 60_000);
  await houdStopIngedrukt(page);
  await page.waitForSelector('[data-test=watch]');

  // De link start de opdracht met begin- en eindtijd van de training.
  const link = await page.getAttribute('[data-test=watch-ophalen]', 'href');
  const tekst = decodeURIComponent(link.split('text=')[1]);
  assert.match(link, /^shortcuts:\/\/run-shortcut\?name=Hardloop%20Watch/);
  assert.match(tekst, /^2026-11-05 12:00:00\n2026-11-05 12:20:0\d$/);

  // Plakken vult hartslag en kcal in.
  await page.evaluate(() => navigator.clipboard.writeText('HLW hartslag=148,4 max=176 kcal=233'));
  await page.getByRole('button', { name: 'Plakken' }).click();
  await page.waitForFunction(() => /van je Watch|niet|Plak/.test(document.querySelector('[data-test=watch-status]').textContent));
  assert.match(await page.textContent('[data-test=watch-status]'), /Hartslag gem\. 148 · max 176 · 233 kcal/);
  assert.equal((await page.textContent('[data-test=sam-kcal]')).trim(), '233');
  await shot('watch-afronden');

  // Onzin op het klembord: duidelijke melding, niets overschreven.
  await page.evaluate(() => navigator.clipboard.writeText('boodschappenlijst'));
  await page.getByRole('button', { name: 'Plakken' }).click();
  await page.waitForFunction(() => /Geen/.test(document.querySelector('[data-test=watch-status]').textContent));
  assert.match(await page.textContent('[data-test=watch-status]'), /Geen Watch-gegevens gevonden/);

  await page.getByRole('button', { name: 'Opslaan als gedaan' }).click();
  const r = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('hardloop-app.resultaten.v1'))));
  assert.equal(r[0].hartslagGem, 148);
  assert.equal(r[0].hartslagMax, 176);
  assert.equal(r[0].kcal, 233);

  // Zichtbaar in Voortgang.
  await page.goto(`${url}#voortgang`);
  assert.match(await page.textContent('[data-test=gelopen]'), /♥ 148/);

  assert.deepEqual(fouten, []);
  console.log('✓ Watch: opdracht starten met begin/eind, plakken vult hartslag en kcal, opgeslagen en zichtbaar in Voortgang');
} finally {
  await sluit();
}
