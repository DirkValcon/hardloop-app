// Apple Watch-gegevens via de Opdrachten-app op de iPhone.
// De web-app kan zelf niet bij Gezondheid. Daarom start de app een opdracht ("Hardloop Watch") met de
// begin- en eindtijd van je training. Die opdracht zoekt je hartslag en actieve energie op, en zet
// een regel tekst op het klembord, bijvoorbeeld:  HLW hartslag=142 max=171 kcal=410
// Terug in de app plak je die regel, en de app vult de gegevens in.

export const OPDRACHT_NAAM = 'Hardloop Watch';

const tweeCijfers = (n) => String(n).padStart(2, '0');

// Lokale tijd als "2026-12-12 19:30:05": dat begrijpt de Opdrachten-app als datum.
export function opdrachtTijd(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${tweeCijfers(d.getMonth() + 1)}-${tweeCijfers(d.getDate())} `
    + `${tweeCijfers(d.getHours())}:${tweeCijfers(d.getMinutes())}:${tweeCijfers(d.getSeconds())}`;
}

// De link die de opdracht start. Begin en eind staan op twee regels in de invoer.
export function opdrachtLink(beginMs, eindMs) {
  const invoer = `${opdrachtTijd(beginMs)}\n${opdrachtTijd(eindMs)}`;
  return `shortcuts://run-shortcut?name=${encodeURIComponent(OPDRACHT_NAAM)}&input=text&text=${encodeURIComponent(invoer)}`;
}

// Leest de tekst van de opdracht. Geeft { hartslagGem, hartslagMax, kcal } terug, met alleen de
// waarden die kloppen, of null als er niets bruikbaars in staat.
// Getallen mogen een komma hebben (de Opdrachten-app schrijft "142,3" op een Nederlandse iPhone).
export function leesWatchTekst(tekst) {
  const waarde = (naam) => {
    const m = String(tekst ?? '').match(new RegExp(`${naam}\\s*[=:]\\s*([\\d.,]+)`, 'i'));
    if (!m) return null;
    const getal = Number(m[1].replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
    return Number.isFinite(getal) ? Math.round(getal) : null;
  };
  const binnen = (n, min, max) => (n !== null && n >= min && n <= max ? n : null);
  const gegevens = {
    hartslagGem: binnen(waarde('hartslag'), 40, 230),
    hartslagMax: binnen(waarde('max'), 40, 240),
    kcal: binnen(waarde('kcal'), 1, 5000),
  };
  const gevonden = Object.fromEntries(Object.entries(gegevens).filter(([, v]) => v !== null));
  return Object.keys(gevonden).length ? gevonden : null;
}

// Korte regel voor in beeld, bijvoorbeeld "Hartslag gem. 142 · max 171".
export function hartslagTekst({ hartslagGem, hartslagMax } = {}) {
  const delen = [];
  if (hartslagGem) delen.push(`gem. ${hartslagGem}`);
  if (hartslagMax) delen.push(`max ${hartslagMax}`);
  return delen.length ? `Hartslag ${delen.join(' · ')}` : '';
}
