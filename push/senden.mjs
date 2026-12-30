// Verschickt fällige Erinnerungen als Web-Push. Läuft in GitHub Actions (.github/workflows/erinnerungen.yml).
// GitHub startet geplante Läufe oft verspätet oder gar nicht. Deshalb schaut jeder Lauf weit voraus,
// wartet auf den nächsten Termin und verschickt ihn pünktlich, statt sich auf die Startzeit zu verlassen.
import * as webpush from 'web-push';
import { termine } from './plan.mjs';
import { lesen, merkeGesendet, merkeLauf, entferneHandy, Abgelehnt } from './speicher.mjs';

const MIN = 60_000;
const VORAUS = 150 * MIN;     // so weit im Voraus wartet ein Lauf auf einen Termin
const NACHHOLEN = 60 * MIN;   // so lange wird Verpasstes noch verschickt
const LAUFZEIT = 200 * MIN;   // danach übernimmt der nächste Lauf
const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, FAMILIENCODE, TEST } = process.env;
const code = (FAMILIENCODE ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const warte = ms => new Promise(r => setTimeout(r, ms));

const TEXTE = {
  m: 'Guten Morgen! Zeit zum Zähneputzen.',
  a: 'Zeit zum Zähneputzen! Die Fee wartet schon.',
  test: 'Test: Die Erinnerungen kommen an.',
};

/** true, wenn alle Handys erreicht sind (abgemeldete werden entfernt) */
async function anAlle(handys, slot) {
  const nachricht = JSON.stringify({ text: TEXTE[slot], tag: `putzen-${slot}` });
  const ok = await Promise.all(handys.map(async h => {
    try {
      await webpush.sendNotification({ endpoint: h.endpoint, keys: { p256dh: h.p256dh, auth: h.auth } }, nachricht, { TTL: 3600, urgency: 'high', timeout: 15_000 });
      return true;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) { await entferneHandy(code, h.id).catch(() => {}); console.log('Ein abgemeldetes Handy entfernt.'); return true }
      console.log(`::warning::Versand an ein Handy fehlgeschlagen (${e.statusCode ?? e.code ?? e.name}).`);
      return false;
    }
  }));
  console.log(`Versand an ${handys.length} Handy(s), ${ok.filter(Boolean).length} ohne Fehler.`);
  return ok.every(Boolean);
}

async function lauf() {
  if (!code || !VAPID_PRIVATE_KEY) { console.log('::notice::Noch nicht eingerichtet: Secrets FAMILIENCODE und VAPID_PRIVATE_KEY fehlen.'); return }
  if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${code}`);
  webpush.setVapidDetails('https://readysetrob.github.io/zahnputz-fee/', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  const start = Date.now();
  let daten = await lesen(code);
  await merkeLauf(code, start);
  if (TEST === 'true') {
    if (!daten?.handys.length) throw new Error('Kein Handy angemeldet. Erst im Eltern-Bereich die Erinnerungen einschalten.');
    if (!await anAlle(daten.handys, 'test')) throw new Error('Testnachricht konnte nicht an alle Handys verschickt werden.');
    return;
  }
  for (;;) {
    const offen = daten?.handys.length ? termine(daten, Date.now(), NACHHOLEN, VORAUS) : [];
    for (const t of offen.filter(t => t.ms <= Date.now()))
      if (await anAlle(daten.handys, t.slot)) { daten.gesendet[t.slot] = t.marke; await merkeGesendet(code, t.slot, t.marke).catch(e => console.log(`::warning::${e.message}`)); t.fertig = true }
    if (!offen.some(t => !t.fertig) || Date.now() - start > LAUFZEIT) break;
    await warte(MIN - Date.now() % MIN + 500);
    // Änderungen aus der App übernehmen; bei kurzer Störung mit dem letzten Stand weitermachen
    const gesendet = daten.gesendet;
    try { daten = await lesen(code); if (daten) daten.gesendet = { ...daten.gesendet, ...gesendet } }
    catch (e) { if (e instanceof Abgelehnt) throw e; console.log(`::warning::${e.message}`) }
  }
  console.log('Kein weiterer Termin in Sicht.');
}

lauf().catch(e => { console.log(`::error::${e.message}`); process.exitCode = 1 });
