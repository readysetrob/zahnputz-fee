import test from 'node:test';
import assert from 'node:assert/strict';
import { ortszeit, termine } from './plan.mjs';

const MIN = 60_000, um = s => Date.parse(s);
const finde = (d, jetzt) => termine(d, um(jetzt), 60 * MIN, 150 * MIN);

test('Ortszeit im Winter und Sommer', () => {
  assert.deepEqual(ortszeit(um('2026-12-30T17:30:00Z')), { tag: 3, datum: '2026-12-30', zeit: '18:30' });
  assert.deepEqual(ortszeit(um('2026-07-05T22:30:00Z')), { tag: 1, datum: '2026-07-06', zeit: '00:30' });
});
test('nur der passende Wochentag', () => {
  const plan = { d3a: '18:30', d4m: '07:00' };
  assert.deepEqual(finde({ plan }, '2026-12-30T17:00:00Z').map(t => t.marke), ['2026-12-30 18:30']);
  assert.equal(finde({ plan }, '2026-12-29T17:00:00Z').length, 0);
});
test('Nachholen bis 60 Minuten, danach nicht mehr', () => {
  const plan = { d3a: '18:30' };
  assert.equal(finde({ plan }, '2026-12-30T18:25:00Z').length, 1);
  assert.equal(finde({ plan }, '2026-12-30T18:35:00Z').length, 0);
});
test('Verschicktes kommt nicht doppelt, geänderte Uhrzeit schon', () => {
  const gesendet = { a: '2026-12-30 18:30' };
  assert.equal(finde({ plan: { d3a: '18:30' }, gesendet }, '2026-12-30T17:31:00Z').length, 0);
  assert.equal(finde({ plan: { d3a: '19:00' }, gesendet }, '2026-12-30T17:31:00Z').length, 1);
});
test('Zeit, die beim Einstellen schon vorbei war, wird nicht nachgeholt', () => {
  assert.equal(finde({ plan: { d3a: '18:30' }, geaendert: um('2026-12-30T17:50:00Z') }, '2026-12-30T17:51:00Z').length, 0);
});
test('Zeitumstellung: doppelte Stunde nur ein Termin, Abendtermin bleibt bei 18:30', () => {
  assert.equal(finde({ plan: { d7m: '02:30' } }, '2026-10-25T00:00:00Z').length, 1);
  assert.equal(finde({ plan: { d7a: '18:30' } }, '2026-10-25T17:00:00Z')[0].ms, um('2026-10-25T17:30:00Z'));
});
test('Mitternacht: Termin am nächsten Tag wird voraus gefunden', () => {
  assert.equal(finde({ plan: { d4m: '00:15' } }, '2026-12-30T22:30:00Z')[0].marke, '2026-12-31 00:15');
});
