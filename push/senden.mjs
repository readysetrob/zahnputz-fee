// Verschickt fällige Erinnerungen als Web-Push. Läuft in GitHub Actions (.github/workflows/erinnerungen.yml).
// GitHub startet geplante Läufe oft verspätet oder gar nicht. Deshalb schaut jeder Lauf weit voraus,
// wartet auf den nächsten Termin und verschickt ihn pünktlich, statt sich auf die Startzeit zu verlassen.
import { createHash } from 'node:crypto';
import * as webpush from 'web-push';
import { termine } from './plan.mjs';
import { lesen, merkeGesendet, merkeLauf, merkeErloschen, entferneHandy, Abgelehnt } from './speicher.mjs';

const MIN = 60_000;
const VORAUS = 150 * MIN;     // so weit im Voraus wartet ein Lauf auf einen Termin
const NACHHOLEN = 60 * MIN;   // so lange wird Verpasstes noch verschickt
const LAUFZEIT = 200 * MIN;   // danach übernimmt der nächste Lauf
const AUFGEBEN = 30 * 24 * 60 * MIN; // so lange bleibt ein erloschenes Handy vermerkt
const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, FAMILIENCODE, TEST } = process.env;
const code = (FAMILIENCODE ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const warte = ms => new Promise(r => setTimeout(r, ms));

const TEXTE = {
  m: 'Guten Morgen! Zeit zum Zähneputzen.',
  a: 'Zeit zum Zähneputzen! Die Fee wartet schon.',
  test: 'Test: Die Erinnerungen kommen an.',
};

const kennung = h => createHash('sha256').update(h.endpoint).digest('hex').slice(0, 8); // für das öffentliche Protokoll

/**
 * Schickt an alle Handys, die noch nicht in `erledigt` stehen, und trägt Erfolge dort ein. true = nichts mehr offen.
 * Kennt der Push-Dienst eine Adresse nicht (404/410), wird bis zu dreimal probiert und das Handy dann als erloschen vermerkt.
 */
async function anAlle(handys, slot, erledigt = new Set(), versuche = new Map()) {
  const nachricht = JSON.stringify({ text: TEXTE[slot], tag: `putzen-${slot}` });
  const offen = handys.filter(h => !erledigt.has(h.id));
  const ergebnis = await Promise.all(offen.map(async h => {
    try {
      await webpush.sendNotification({ endpoint: h.endpoint, keys: { p256dh: h.p256dh, auth: h.auth } }, nachricht, { TTL: 3600, urgency: 'high', timeout: 15_000 });
      erledigt.add(h.id);
      console.log(`Handy ${kennung(h)}: angenommen.`);
      return true;
    } catch (e) {
      console.log(`::warning::Handy ${kennung(h)}: Versand fehlgeschlagen (${e.statusCode ?? e.code ?? e.name}), angemeldet seit ${h.s ?? 'unbekannt'}.`);
      if (e.statusCode !== 404 && e.statusCode !== 410) return false;
      const n = (versuche.get(h.id) ?? 0) + 1;
      versuche.set(h.id, n);
      if (n < 3 && !h.x) return false;
      if (!h.x) await merkeErloschen(code, h.id, new Date().toISOString()).catch(() => {});
      else if (Date.now() - Date.parse(h.x) > AUFGEBEN) await entferneHandy(code, h.id).catch(() => {});
      erledigt.add(h.id);
      return false;
    }
  }));
  console.log(`Versand an ${offen.length} Handy(s), ${ergebnis.filter(Boolean).length} angenommen.`);
  return handys.every(h => erledigt.has(h.id));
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
  const stand = new Map(); // je Termin: welche Handys schon erreicht sind
  for (;;) {
    const offen = daten?.handys.length ? termine(daten, Date.now(), NACHHOLEN, VORAUS) : [];
    for (const t of offen.filter(t => t.ms <= Date.now())) {
      if (!stand.has(t.marke + t.slot)) stand.set(t.marke + t.slot, [new Set(), new Map()]);
      if (await anAlle(daten.handys, t.slot, ...stand.get(t.marke + t.slot))) { daten.gesendet[t.slot] = t.marke; await merkeGesendet(code, t.slot, t.marke).catch(e => console.log(`::warning::${e.message}`)); t.fertig = true }
    }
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
