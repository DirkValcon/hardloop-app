import { test } from 'node:test';
import assert from 'node:assert/strict';
import { opdrachtTijd, opdrachtLink, leesWatchTekst, hartslagTekst } from '../js/watch.js';
import { laadResultaten, markeerGedaan } from '../js/resultaten.js';
import { maakPlan } from '../js/schema.js';
import { DIRK_PROFIEL } from './fixtures.js';

test('tijd voor de opdracht in lokale tijd', () => {
  const ms = new Date(2026, 11, 12, 9, 5, 7).getTime();
  assert.equal(opdrachtTijd(ms), '2026-12-12 09:05:07');
});

test('link start de opdracht met begin en eind op twee regels', () => {
  const b = new Date(2026, 11, 12, 19, 0, 0).getTime();
  const link = opdrachtLink(b, b + 45 * 60000);
  assert.ok(link.startsWith('shortcuts://run-shortcut?name=Hardloop%20Watch&input=text&text='));
  const tekst = decodeURIComponent(link.split('text=')[1]);
  assert.equal(tekst, '2026-12-12 19:00:00\n2026-12-12 19:45:00');
});

test('tekst van de opdracht lezen, ook met komma’s', () => {
  assert.deepEqual(leesWatchTekst('HLW hartslag=142,6 max=171 kcal=410,2'), { hartslagGem: 143, hartslagMax: 171, kcal: 410 });
  assert.deepEqual(leesWatchTekst('hartslag: 150\nmax: 180\nkcal: 1.234'), { hartslagGem: 150, hartslagMax: 180, kcal: 1234 });
  assert.deepEqual(leesWatchTekst('HLW hartslag=0 max= kcal=300'), { kcal: 300 });
  assert.equal(leesWatchTekst('iets anders'), null);
  assert.equal(leesWatchTekst(''), null);
});

test('hartslagtekst', () => {
  assert.equal(hartslagTekst({ hartslagGem: 142, hartslagMax: 171 }), 'Hartslag gem. 142 · max 171');
  assert.equal(hartslagTekst({}), '');
});

test('hartslag wordt alleen opgeslagen als die er is', () => {
  const o = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
  const t = maakPlan(DIRK_PROFIEL, { vandaag: '2026-10-30' }).weken[0].trainingen[0];
  markeerGedaan(o, t, { afstandKm: 5, duurMin: 40, kcal: 400, hartslagGem: 142.4, hartslagMax: 171 }, '2026-11-03');
  assert.equal(laadResultaten(o)[t.id].hartslagGem, 142);
  assert.equal(laadResultaten(o)[t.id].hartslagMax, 171);
  markeerGedaan(o, t, { afstandKm: 5, duurMin: 40, kcal: 400 }, '2026-11-03');
  assert.ok(!('hartslagGem' in laadResultaten(o)[t.id]));
});
