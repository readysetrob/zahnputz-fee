// Zugriff auf das Dokument erinnerungen/<code> in Firestore (dieselbe öffentliche Schnittstelle wie die App).
const { FIREBASE_PROJEKT, FIREBASE_KEY, FIRESTORE_BASIS = 'https://firestore.googleapis.com' } = process.env;

export class Abgelehnt extends Error {}

async function ruf(code, opt = {}, maske = []) {
  const q = new URLSearchParams({ key: FIREBASE_KEY });
  maske.forEach(m => q.append('updateMask.fieldPaths', m));
  const res = await fetch(`${FIRESTORE_BASIS}/v1/projects/${FIREBASE_PROJEKT}/databases/(default)/documents/erinnerungen/${code}?${q}`,
    { ...opt, signal: AbortSignal.timeout(15_000) });
  if (res.status === 403) throw new Abgelehnt('Firestore lehnt den Zugriff ab: FAMILIENCODE oder veröffentlichte Regeln prüfen.');
  return res;
}

const texte = m => Object.fromEntries(Object.entries(m?.mapValue?.fields ?? {}).map(([k, v]) => [k, v.stringValue]));

/** Liefert null, wenn noch nie Erinnerungen eingestellt wurden. */
export async function lesen(code) {
  const res = await ruf(code);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore antwortet mit ${res.status}`);
  const f = (await res.json()).fields ?? {};
  return {
    plan: texte(f.p),
    gesendet: texte(f.z),
    geaendert: Number(f.t?.integerValue ?? 0),
    handys: Object.entries(f.h?.mapValue?.fields ?? {}).map(([id, v]) => ({ id, ...texte(v) })).filter(h => h.endpoint),
  };
}

async function schreiben(code, fields, maske) {
  const res = await ruf(code, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) }, maske);
  if (!res.ok) throw new Error(`Firestore antwortet beim Schreiben mit ${res.status}`);
}
export const merkeGesendet = (code, slot, marke) => schreiben(code, { z: { mapValue: { fields: { [slot]: { stringValue: marke } } } } }, [`z.${slot}`]);
export const merkeLauf = (code, ms) => schreiben(code, { l: { integerValue: String(ms) } }, ['l']);
/** x = seit wann der Push-Dienst die Adresse nicht mehr kennt. Die App sieht das beim Öffnen und meldet sich neu an. */
export const merkeErloschen = (code, id, seit) => schreiben(code, { h: { mapValue: { fields: { [id]: { mapValue: { fields: { x: { stringValue: seit } } } } } } } }, [`h.${id}.x`]);
export const entferneHandy = (code, id) => schreiben(code, {}, [`h.${id}`]);
