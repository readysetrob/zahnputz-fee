// Zeitrechnung ohne Netz, damit sie sich testen lässt.
const ZONE = 'Europe/Berlin';
const MIN = 60_000;
const TAGE = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** Ortszeit zu einem Zeitpunkt: Wochentag 1–7 (Mo–So), Datum, HH:MM */
export function ortszeit(ms) {
  const t = Object.fromEntries(fmt.formatToParts(ms).map(p => [p.type, p.value]));
  return { tag: TAGE[t.weekday], datum: `${t.year}-${t.month}-${t.day}`, zeit: `${t.hour}:${t.minute}` };
}

/**
 * Alle noch nicht verschickten Erinnerungen zwischen (jetzt − nachholen) und (jetzt + voraus).
 * plan: {"d1m":"07:00","d1a":"18:30", …}  gesendet: {m:"2026-12-30 07:00", a:…}
 * geaendert: Zeitpunkt der letzten Planänderung. Was davor lag, wird nicht nachgeholt.
 */
export function termine({ plan, gesendet = {}, geaendert = 0 }, jetzt, nachholen, voraus) {
  const treffer = [];
  for (let ms = Math.floor((jetzt - nachholen) / MIN) * MIN; ms <= jetzt + voraus; ms += MIN) {
    if (ms < geaendert) continue;
    const o = ortszeit(ms);
    for (const slot of ['m', 'a']) {
      const marke = `${o.datum} ${o.zeit}`;
      if (plan[`d${o.tag}${slot}`] === o.zeit && gesendet[slot] !== marke && !treffer.some(t => t.slot === slot && t.marke === marke))
        treffer.push({ slot, ms, marke });
    }
  }
  return treffer;
}
